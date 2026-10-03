import pool from "../config/database.js";


/*
|--------------------------------------------------------------------------
| MESSAGE SERVICE
|--------------------------------------------------------------------------
|
| Production responsibilities:
|
| - Conversation creation
| - Conversation retrieval
| - Conversation membership validation
| - Message creation
| - Message retrieval
| - Message editing
| - Message deletion
| - Read status
| - Conversation members
| - Unread counts
| - Company-level isolation
|
|--------------------------------------------------------------------------
|
| Existing database relationships:
|
| company_members.company_id -> companies.id
| company_members.user_id    -> users.id
| conversation_members.conversation_id -> conversations.id
| conversation_members.user_id         -> users.id
| conversations.company_id             -> companies.id
| conversations.created_by             -> users.id
| conversations.project_id             -> projects.id
| messages.conversation_id             -> conversations.id
| messages.sender_id                   -> users.id
|
|--------------------------------------------------------------------------
*/


/* =========================================================
   HELPERS
========================================================= */


/*
|--------------------------------------------------------------------------
| SERVICE ERROR
|--------------------------------------------------------------------------
*/

function createServiceError(
  message,
  statusCode = 500
) {
  const error =
    new Error(message);

  error.statusCode =
    statusCode;

  return error;
}


/*
|--------------------------------------------------------------------------
| NORMALIZE UUID ARRAY
|--------------------------------------------------------------------------
*/

function normalizeUuidArray(
  values
) {
  if (
    !Array.isArray(values)
  ) {
    return [];
  }

  return [
    ...new Set(
      values
        .filter(Boolean)
        .map(
          (value) =>
            String(value).trim()
        )
        .filter(Boolean)
    ),
  ];
}


/*
|--------------------------------------------------------------------------
| NORMALIZE STRING
|--------------------------------------------------------------------------
*/

function normalizeString(
  value
) {
  if (
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const normalized =
    String(value).trim();

  return normalized || null;
}


/*
|--------------------------------------------------------------------------
| VERIFY CONVERSATION ACCESS
|--------------------------------------------------------------------------
|
| Confirms:
|
| 1. Conversation exists.
| 2. Conversation belongs to the authenticated user's company.
| 3. Authenticated user belongs to the conversation.
|
|--------------------------------------------------------------------------
*/

async function assertConversationAccess(
  client,
  {
    conversationId,
    companyId,
    userId,
  }
) {
  const result =
    await client.query(
      `
      SELECT
        c.id,
        c.company_id,
        c.project_id,
        c.created_by,
        c.title,
        c.is_group,
        c.created_at,
        c.updated_at

      FROM conversations c

      INNER JOIN conversation_members cm
        ON cm.conversation_id = c.id

      WHERE c.id = $1
        AND c.company_id = $2
        AND cm.user_id = $3

      LIMIT 1
      `,
      [
        conversationId,
        companyId,
        userId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    /*
    |--------------------------------------------------------------------------
    | Determine whether conversation exists.
    |--------------------------------------------------------------------------
    */

    const conversationResult =
      await client.query(
        `
        SELECT
          id,
          company_id
        FROM conversations
        WHERE id = $1
        LIMIT 1
        `,
        [
          conversationId,
        ]
      );


    if (
      conversationResult.rows.length ===
      0
    ) {
      throw createServiceError(
        "Conversation not found.",
        404
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Conversation exists but user has no access.
    |--------------------------------------------------------------------------
    */

    throw createServiceError(
      "You do not have access to this conversation.",
      403
    );
  }


  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| VERIFY USER BELONGS TO COMPANY
|--------------------------------------------------------------------------
*/

async function assertCompanyUser(
  client,
  {
    companyId,
    userId,
  }
) {
  const result =
    await client.query(
      `
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.avatar_url,
        u.is_active

      FROM users u

      INNER JOIN company_members cm
        ON cm.user_id = u.id

      WHERE u.id = $1
        AND cm.company_id = $2
        AND u.is_active = TRUE

      LIMIT 1
      `,
      [
        userId,
        companyId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    throw createServiceError(
      "The selected user is not an active member of this company.",
      400
    );
  }


  return result.rows[0];
}


/*
|--------------------------------------------------------------------------
| VERIFY PROJECT
|--------------------------------------------------------------------------
|
| Used when creating a project conversation.
|
|--------------------------------------------------------------------------
*/

async function assertProjectBelongsToCompany(
  client,
  {
    projectId,
    companyId,
  }
) {
  if (!projectId) {
    return null;
  }


  const result =
    await client.query(
      `
      SELECT
        id,
        company_id,
        name

      FROM projects

      WHERE id = $1
        AND company_id = $2

      LIMIT 1
      `,
      [
        projectId,
        companyId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    throw createServiceError(
      "The selected project could not be found in your company.",
      400
    );
  }


  return result.rows[0];
}


/* =========================================================
   CREATE CONVERSATION
========================================================= */

export async function createConversation({
  companyId,
  createdBy,
  title = null,
  projectId = null,
  isGroup = false,
  memberIds = [],
}) {
  const client =
    await pool.connect();


  try {
    await client.query(
      "BEGIN"
    );


    /*
    |--------------------------------------------------------------------------
    | Validate creator
    |--------------------------------------------------------------------------
    */

    await assertCompanyUser(
      client,
      {
        companyId,
        userId: createdBy,
      }
    );


    /*
    |--------------------------------------------------------------------------
    | Validate project
    |--------------------------------------------------------------------------
    */

    await assertProjectBelongsToCompany(
      client,
      {
        projectId,
        companyId,
      }
    );


    /*
    |--------------------------------------------------------------------------
    | Normalize members
    |--------------------------------------------------------------------------
    */

    const normalizedMemberIds =
      normalizeUuidArray(
        memberIds
      );


    /*
    |--------------------------------------------------------------------------
    | Always include creator
    |--------------------------------------------------------------------------
    */

    const allMemberIds =
      normalizeUuidArray([
        createdBy,
        ...normalizedMemberIds,
      ]);


    /*
    |--------------------------------------------------------------------------
    | Direct conversation handling
    |--------------------------------------------------------------------------
    |
    | A non-group conversation should contain exactly two participants.
    |
    |--------------------------------------------------------------------------
    */

    const normalizedIsGroup =
      Boolean(isGroup);


    if (
      !normalizedIsGroup &&
      allMemberIds.length !== 2
    ) {
      throw createServiceError(
        "A direct conversation must contain exactly two users.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Group conversation validation
    |--------------------------------------------------------------------------
    */

    if (
      normalizedIsGroup &&
      allMemberIds.length < 2
    ) {
      throw createServiceError(
        "A group conversation must contain at least two users.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Validate every member
    |--------------------------------------------------------------------------
    */

    for (
      const userId of allMemberIds
    ) {
      await assertCompanyUser(
        client,
        {
          companyId,
          userId,
        }
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Prevent duplicate direct conversations
    |--------------------------------------------------------------------------
    |
    | If this is a direct conversation, return the existing conversation
    | when the same two users already have one.
    |
    |--------------------------------------------------------------------------
    */

    if (
      !normalizedIsGroup
    ) {
      const existingConversation =
        await client.query(
          `
          SELECT
            c.id

          FROM conversations c

          WHERE c.company_id = $1
            AND c.is_group = FALSE
            AND (
              $2::uuid IS NULL
              OR c.project_id = $2
            )

            AND (
              SELECT COUNT(*)
              FROM conversation_members cm
              WHERE cm.conversation_id = c.id
            ) = 2

            AND EXISTS (
              SELECT 1
              FROM conversation_members cm1
              WHERE cm1.conversation_id = c.id
                AND cm1.user_id = $3
            )

            AND EXISTS (
              SELECT 1
              FROM conversation_members cm2
              WHERE cm2.conversation_id = c.id
                AND cm2.user_id = $4
            )

          ORDER BY c.updated_at DESC

          LIMIT 1
          `,
          [
            companyId,
            projectId || null,
            allMemberIds[0],
            allMemberIds[1],
          ]
        );


      if (
        existingConversation.rows.length >
        0
      ) {
        await client.query(
          "COMMIT"
        );


        return getConversationById({
          conversationId:
            existingConversation
              .rows[0]
              .id,

          companyId,

          userId: createdBy,
        });
      }
    }


    /*
    |--------------------------------------------------------------------------
    | Conversation title
    |--------------------------------------------------------------------------
    */

    const normalizedTitle =
      normalizeString(title);


    /*
    |--------------------------------------------------------------------------
    | Insert conversation
    |--------------------------------------------------------------------------
    */

    const conversationResult =
      await client.query(
        `
        INSERT INTO conversations (
          company_id,
          project_id,
          created_by,
          title,
          is_group
        )

        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5
        )

        RETURNING
          id,
          company_id,
          project_id,
          created_by,
          title,
          is_group,
          created_at,
          updated_at
        `,
        [
          companyId,
          projectId || null,
          createdBy,
          normalizedTitle,
          normalizedIsGroup,
        ]
      );


    const conversation =
      conversationResult.rows[0];


    /*
    |--------------------------------------------------------------------------
    | Insert members
    |--------------------------------------------------------------------------
    */

    for (
      const userId of allMemberIds
    ) {
      await client.query(
        `
        INSERT INTO conversation_members (
          conversation_id,
          user_id
        )

        VALUES (
          $1,
          $2
        )

        ON CONFLICT (
          conversation_id,
          user_id
        )
        DO NOTHING
        `,
        [
          conversation.id,
          userId,
        ]
      );
    }


    await client.query(
      "COMMIT"
    );


    /*
    |--------------------------------------------------------------------------
    | Return complete conversation
    |--------------------------------------------------------------------------
    */

    return getConversationById({
      conversationId:
        conversation.id,

      companyId,

      userId: createdBy,
    });
  } catch (error) {
    await client.query(
      "ROLLBACK"
    );

    throw error;
  } finally {
    client.release();
  }
}


/* =========================================================
   GET USER CONVERSATIONS
========================================================= */

export async function getUserConversations({
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Make sure user belongs to company
  |--------------------------------------------------------------------------
  */

  await assertCompanyUser(
    pool,
    {
      companyId,
      userId,
    }
  );


  const result =
    await pool.query(
      `
      SELECT
        c.id,
        c.company_id,
        c.project_id,
        c.created_by,
        c.title,
        c.is_group,
        c.created_at,
        c.updated_at,
        $2::uuid AS current_user_id,

        p.name AS project_name,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email,

        latest_message.id AS latest_message_id,
        latest_message.message AS latest_message,
        latest_message.sender_id AS latest_message_sender_id,
        latest_message.attachment_url AS latest_attachment_url,
        latest_message.attachment_name AS latest_attachment_name,
        latest_message.attachment_type AS latest_attachment_type,
        latest_message.created_at AS latest_message_created_at,

        COALESCE(unread.unread_count, 0) AS unread_count,

        COALESCE(
          members.member_count,
          0
        ) AS member_count

      FROM conversations c

      INNER JOIN conversation_members current_member
        ON current_member.conversation_id = c.id
        AND current_member.user_id = $2

      LEFT JOIN projects p
        ON p.id = c.project_id

      LEFT JOIN users creator
        ON creator.id = c.created_by

      LEFT JOIN LATERAL (
        SELECT
          m.id,
          m.message,
          m.sender_id,
          m.attachment_url,
          m.attachment_name,
          m.attachment_type,
          m.created_at

        FROM messages m

        WHERE m.conversation_id = c.id

        ORDER BY m.created_at DESC

        LIMIT 1
      ) latest_message
        ON TRUE

      LEFT JOIN LATERAL (
        SELECT
          COUNT(*)::INTEGER AS unread_count

        FROM messages m

        WHERE m.conversation_id = c.id
          AND m.sender_id <> $2
          AND m.created_at >
            COALESCE(
              current_member.last_read_at,
              TIMESTAMPTZ 'epoch'
            )
      ) unread
        ON TRUE

      LEFT JOIN LATERAL (
        SELECT
          COUNT(*)::INTEGER AS member_count

        FROM conversation_members cm

        WHERE cm.conversation_id = c.id
      ) members
        ON TRUE

      WHERE c.company_id = $1

      ORDER BY
        COALESCE(
          latest_message.created_at,
          c.updated_at,
          c.created_at
        ) DESC
      `,
      [
        companyId,
        userId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Add direct-conversation display name
  |--------------------------------------------------------------------------
  */

  const conversations =
    await Promise.all(
      result.rows.map(
        async (conversation) => {
          let displayName =
            conversation.title;


          if (
            !conversation.is_group
          ) {
            const otherMember =
              await pool.query(
                `
                SELECT
                  u.id,
                  u.first_name,
                  u.last_name,
                  u.email,
                  u.avatar_url

                FROM conversation_members cm

                INNER JOIN users u
                  ON u.id = cm.user_id

                WHERE cm.conversation_id = $1
                  AND cm.user_id <> $2

                LIMIT 1
                `,
                [
                  conversation.id,
                  userId,
                ]
              );


            if (
              otherMember.rows.length >
              0
            ) {
              const member =
                otherMember.rows[0];


              displayName =
                [
                  member.first_name,
                  member.last_name,
                ]
                  .filter(Boolean)
                  .join(" ") ||
                member.email;
            }
          }


          return {
            ...conversation,

            unread_count:
              Number(
                conversation.unread_count ||
                  0
              ),

            member_count:
              Number(
                conversation.member_count ||
                  0
              ),

            display_name:
              displayName ||
              "Conversation",
          };
        }
      )
    );


  return conversations;
}


/* =========================================================
   GET SINGLE CONVERSATION
========================================================= */

export async function getConversationById({
  conversationId,
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify access
  |--------------------------------------------------------------------------
  */

  await assertConversationAccess(
    pool,
    {
      conversationId,
      companyId,
      userId,
    }
  );


  const result =
    await pool.query(
      `
      SELECT
        c.id,
        c.company_id,
        c.project_id,
        c.created_by,
        c.title,
        c.is_group,
        c.created_at,
        c.updated_at,

        p.name AS project_name,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM conversations c

      LEFT JOIN projects p
        ON p.id = c.project_id

      LEFT JOIN users creator
        ON creator.id = c.created_by

      WHERE c.id = $1
        AND c.company_id = $2

      LIMIT 1
      `,
      [
        conversationId,
        companyId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    throw createServiceError(
      "Conversation not found.",
      404
    );
  }


  const conversation =
    result.rows[0];


  /*
  |--------------------------------------------------------------------------
  | Members
  |--------------------------------------------------------------------------
  */

  const membersResult =
    await pool.query(
      `
      SELECT
        cm.id,
        cm.conversation_id,
        cm.user_id,
        cm.joined_at,
        cm.last_read_at,

        u.first_name,
        u.last_name,
        u.email,
        u.avatar_url,
        u.is_active

      FROM conversation_members cm

      INNER JOIN users u
        ON u.id = cm.user_id

      WHERE cm.conversation_id = $1

      ORDER BY cm.joined_at ASC
      `,
      [
        conversationId,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Display name for direct conversation
  |--------------------------------------------------------------------------
  */

  let displayName =
    conversation.title;


  if (
    !conversation.is_group
  ) {
    const otherMember =
      membersResult.rows.find(
        (member) =>
          String(member.user_id) !==
          String(userId)
      );


    if (otherMember) {
      displayName =
        [
          otherMember.first_name,
          otherMember.last_name,
        ]
          .filter(Boolean)
          .join(" ") ||
        otherMember.email;
    }
  }


  return {
    ...conversation,

    display_name:
      displayName ||
      "Conversation",

    members:
      membersResult.rows,

    member_count:
      membersResult.rows.length,
  };
}


/* =========================================================
   GET CONVERSATION MESSAGES
========================================================= */

export async function getConversationMessages({
  conversationId,
  companyId,
  userId,
  limit = 50,
  before = null,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify access
  |--------------------------------------------------------------------------
  */

  await assertConversationAccess(
    pool,
    {
      conversationId,
      companyId,
      userId,
    }
  );


  const safeLimit =
    Math.min(
      Math.max(
        Number(limit) || 50,
        1
      ),
      100
    );


  /*
  |--------------------------------------------------------------------------
  | Optional cursor
  |--------------------------------------------------------------------------
  |
  | If before is supplied, we use the message's created_at and id
  | as the pagination cursor.
  |
  |--------------------------------------------------------------------------
  */

  let result;


  if (before) {
    result =
      await pool.query(
        `
        SELECT
          m.id,
          m.conversation_id,
          m.sender_id,
          m.message,
          m.attachment_url,
          m.attachment_name,
          m.attachment_type,
          m.is_edited,
          m.edited_at,
          m.created_at,
          m.updated_at,

          u.first_name AS sender_first_name,
          u.last_name AS sender_last_name,
          u.email AS sender_email,
          u.avatar_url AS sender_avatar_url

        FROM messages m

        INNER JOIN conversations c
          ON c.id = m.conversation_id

        INNER JOIN users u
          ON u.id = m.sender_id

        WHERE m.conversation_id = $1
          AND c.company_id = $2

          AND (
            m.created_at,
            m.id
          ) < (
            SELECT
              before_message.created_at,
              before_message.id

            FROM messages before_message

            WHERE before_message.id = $3
              AND before_message.conversation_id = $1

            LIMIT 1
          )

        ORDER BY
          m.created_at DESC,
          m.id DESC

        LIMIT $4
        `,
        [
          conversationId,
          companyId,
          before,
          safeLimit,
        ]
      );
  } else {
    result =
      await pool.query(
        `
        SELECT
          m.id,
          m.conversation_id,
          m.sender_id,
          m.message,
          m.attachment_url,
          m.attachment_name,
          m.attachment_type,
          m.is_edited,
          m.edited_at,
          m.created_at,
          m.updated_at,

          u.first_name AS sender_first_name,
          u.last_name AS sender_last_name,
          u.email AS sender_email,
          u.avatar_url AS sender_avatar_url

        FROM messages m

        INNER JOIN conversations c
          ON c.id = m.conversation_id

        INNER JOIN users u
          ON u.id = m.sender_id

        WHERE m.conversation_id = $1
          AND c.company_id = $2

        ORDER BY
          m.created_at DESC,
          m.id DESC

        LIMIT $3
        `,
        [
          conversationId,
          companyId,
          safeLimit,
        ]
      );
  }


  /*
  |--------------------------------------------------------------------------
  | Return chronological order
  |--------------------------------------------------------------------------
  */

  return result.rows.reverse();
}


/* =========================================================
   CREATE MESSAGE
========================================================= */

export async function createMessage({
  conversationId,
  companyId,
  senderId,
  message = null,
  attachmentUrl = null,
  attachmentName = null,
  attachmentType = null,
}) {
  const client =
    await pool.connect();


  try {
    await client.query(
      "BEGIN"
    );


    /*
    |--------------------------------------------------------------------------
    | Verify sender has conversation access
    |--------------------------------------------------------------------------
    */

    await assertConversationAccess(
      client,
      {
        conversationId,
        companyId,
        userId: senderId,
      }
    );


    const normalizedMessage =
      normalizeString(
        message
      );


    const normalizedAttachmentUrl =
      normalizeString(
        attachmentUrl
      );


    const normalizedAttachmentName =
      normalizeString(
        attachmentName
      );


    const normalizedAttachmentType =
      normalizeString(
        attachmentType
      );


    /*
    |--------------------------------------------------------------------------
    | Validate content
    |--------------------------------------------------------------------------
    */

    if (
      !normalizedMessage &&
      !normalizedAttachmentUrl
    ) {
      throw createServiceError(
        "Message content or an attachment is required.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Insert message
    |--------------------------------------------------------------------------
    */

    const result =
      await client.query(
        `
        INSERT INTO messages (
          conversation_id,
          sender_id,
          message,
          attachment_url,
          attachment_name,
          attachment_type
        )

        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6
        )

        RETURNING
          id,
          conversation_id,
          sender_id,
          message,
          attachment_url,
          attachment_name,
          attachment_type,
          is_edited,
          edited_at,
          created_at,
          updated_at
        `,
        [
          conversationId,
          senderId,
          normalizedMessage || "",
          normalizedAttachmentUrl,
          normalizedAttachmentName,
          normalizedAttachmentType,
        ]
      );


    const createdMessage =
      result.rows[0];


    /*
    |--------------------------------------------------------------------------
    | Update conversation timestamp
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      UPDATE conversations

      SET updated_at = NOW()

      WHERE id = $1
        AND company_id = $2
      `,
      [
        conversationId,
        companyId,
      ]
    );


    /*
    |--------------------------------------------------------------------------
    | Add sender information
    |--------------------------------------------------------------------------
    */

    const senderResult =
      await client.query(
        `
        SELECT
          id,
          first_name,
          last_name,
          email,
          avatar_url

        FROM users

        WHERE id = $1

        LIMIT 1
        `,
        [
          senderId,
        ]
      );


    await client.query(
      "COMMIT"
    );


    return {
      ...createdMessage,

      sender_first_name:
        senderResult.rows[0]
          ?.first_name || null,

      sender_last_name:
        senderResult.rows[0]
          ?.last_name || null,

      sender_email:
        senderResult.rows[0]
          ?.email || null,

      sender_avatar_url:
        senderResult.rows[0]
          ?.avatar_url || null,
    };
  } catch (error) {
    await client.query(
      "ROLLBACK"
    );

    throw error;
  } finally {
    client.release();
  }
}


/* =========================================================
   UPDATE MESSAGE
========================================================= */

export async function updateMessage({
  messageId,
  companyId,
  userId,
  message,
}) {
  const normalizedMessage =
    normalizeString(
      message
    );


  if (!normalizedMessage) {
    throw createServiceError(
      "Message content is required.",
      400
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Only the original sender can edit the message.
  |--------------------------------------------------------------------------
  */

  const result =
    await pool.query(
      `
      UPDATE messages m

      SET
        message = $1,
        is_edited = TRUE,
        edited_at = NOW(),
        updated_at = NOW()

      FROM conversations c

      WHERE m.id = $2
        AND m.conversation_id = c.id
        AND c.company_id = $3
        AND m.sender_id = $4

      RETURNING
        m.id,
        m.conversation_id,
        m.sender_id,
        m.message,
        m.attachment_url,
        m.attachment_name,
        m.attachment_type,
        m.is_edited,
        m.edited_at,
        m.created_at,
        m.updated_at
      `,
      [
        normalizedMessage,
        messageId,
        companyId,
        userId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    /*
    |--------------------------------------------------------------------------
    | Determine whether message exists.
    |--------------------------------------------------------------------------
    */

    const existing =
      await pool.query(
        `
        SELECT
          m.id,
          m.sender_id,
          c.company_id

        FROM messages m

        INNER JOIN conversations c
          ON c.id = m.conversation_id

        WHERE m.id = $1

        LIMIT 1
        `,
        [
          messageId,
        ]
      );


    if (
      existing.rows.length === 0
    ) {
      throw createServiceError(
        "Message not found.",
        404
      );
    }


    if (
      String(
        existing.rows[0].company_id
      ) !==
      String(companyId)
    ) {
      throw createServiceError(
        "Message not found.",
        404
      );
    }


    if (
      String(
        existing.rows[0].sender_id
      ) !==
      String(userId)
    ) {
      throw createServiceError(
        "You can only edit your own messages.",
        403
      );
    }


    throw createServiceError(
      "Unable to update message.",
      400
    );
  }


  /*
  |--------------------------------------------------------------------------
  | Add sender information
  |--------------------------------------------------------------------------
  */

  const updatedMessage =
    result.rows[0];


  const senderResult =
    await pool.query(
      `
      SELECT
        id,
        first_name,
        last_name,
        email,
        avatar_url

      FROM users

      WHERE id = $1

      LIMIT 1
      `,
      [
        updatedMessage.sender_id,
      ]
    );


  return {
    ...updatedMessage,

    sender_first_name:
      senderResult.rows[0]
        ?.first_name || null,

    sender_last_name:
      senderResult.rows[0]
        ?.last_name || null,

    sender_email:
      senderResult.rows[0]
        ?.email || null,

    sender_avatar_url:
      senderResult.rows[0]
        ?.avatar_url || null,
  };
}


/* =========================================================
   DELETE MESSAGE
========================================================= */

export async function deleteMessage({
  messageId,
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Only sender can delete their message.
  |--------------------------------------------------------------------------
  */

  const result =
    await pool.query(
      `
      DELETE FROM messages m

      USING conversations c

      WHERE m.id = $1
        AND m.conversation_id = c.id
        AND c.company_id = $2
        AND m.sender_id = $3

      RETURNING
        m.id,
        m.conversation_id,
        m.sender_id,
        m.message,
        m.attachment_url,
        m.attachment_name,
        m.attachment_type,
        m.is_edited,
        m.edited_at,
        m.created_at,
        m.updated_at
      `,
      [
        messageId,
        companyId,
        userId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    /*
    |--------------------------------------------------------------------------
    | Determine actual failure.
    |--------------------------------------------------------------------------
    */

    const existing =
      await pool.query(
        `
        SELECT
          m.id,
          m.sender_id,
          c.company_id

        FROM messages m

        INNER JOIN conversations c
          ON c.id = m.conversation_id

        WHERE m.id = $1

        LIMIT 1
        `,
        [
          messageId,
        ]
      );


    if (
      existing.rows.length === 0
    ) {
      throw createServiceError(
        "Message not found.",
        404
      );
    }


    if (
      String(
        existing.rows[0].company_id
      ) !==
      String(companyId)
    ) {
      throw createServiceError(
        "Message not found.",
        404
      );
    }


    if (
      String(
        existing.rows[0].sender_id
      ) !==
      String(userId)
    ) {
      throw createServiceError(
        "You can only delete your own messages.",
        403
      );
    }


    throw createServiceError(
      "Unable to delete message.",
      400
    );
  }


  return result.rows[0];
}


/* =========================================================
   MARK CONVERSATION AS READ
========================================================= */

export async function markConversationAsRead({
  conversationId,
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify access
  |--------------------------------------------------------------------------
  */

  await assertConversationAccess(
    pool,
    {
      conversationId,
      companyId,
      userId,
    }
  );


  /*
  |--------------------------------------------------------------------------
  | Update member read timestamp
  |--------------------------------------------------------------------------
  */

  const result =
    await pool.query(
      `
      UPDATE conversation_members

      SET last_read_at = NOW()

      WHERE conversation_id = $1
        AND user_id = $2

      RETURNING
        id,
        conversation_id,
        user_id,
        joined_at,
        last_read_at
      `,
      [
        conversationId,
        userId,
      ]
    );


  if (
    result.rows.length === 0
  ) {
    throw createServiceError(
      "Conversation membership could not be updated.",
      400
    );
  }


  return result.rows[0];
}


/* =========================================================
   GET CONVERSATION MEMBERS
========================================================= */

export async function getConversationMembers({
  conversationId,
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify requesting user has access
  |--------------------------------------------------------------------------
  */

  await assertConversationAccess(
    pool,
    {
      conversationId,
      companyId,
      userId,
    }
  );


  const result =
    await pool.query(
      `
      SELECT
        cm.id,
        cm.conversation_id,
        cm.user_id,
        cm.joined_at,
        cm.last_read_at,

        u.first_name,
        u.last_name,
        u.email,
        u.avatar_url,
        u.is_active

      FROM conversation_members cm

      INNER JOIN users u
        ON u.id = cm.user_id

      WHERE cm.conversation_id = $1

      ORDER BY cm.joined_at ASC
      `,
      [
        conversationId,
      ]
    );


  return result.rows;
}


/* =========================================================
   ADD CONVERSATION MEMBER
========================================================= */

export async function addConversationMember({
  conversationId,
  companyId,
  requesterId,
  userId,
}) {
  const client =
    await pool.connect();


  try {
    await client.query(
      "BEGIN"
    );


    /*
    |--------------------------------------------------------------------------
    | Verify requester access
    |--------------------------------------------------------------------------
    */

    const conversation =
      await assertConversationAccess(
        client,
        {
          conversationId,
          companyId,
          userId:
            requesterId,
        }
      );


    /*
    |--------------------------------------------------------------------------
    | Only group conversations can have members added.
    |--------------------------------------------------------------------------
    */

    if (
      !conversation.is_group
    ) {
      throw createServiceError(
        "Members cannot be added to a direct conversation.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Verify target user
    |--------------------------------------------------------------------------
    */

    await assertCompanyUser(
      client,
      {
        companyId,
        userId,
      }
    );


    /*
    |--------------------------------------------------------------------------
    | Check whether member already exists
    |--------------------------------------------------------------------------
    */

    const existing =
      await client.query(
        `
        SELECT
          id,
          conversation_id,
          user_id,
          joined_at,
          last_read_at

        FROM conversation_members

        WHERE conversation_id = $1
          AND user_id = $2

        LIMIT 1
        `,
        [
          conversationId,
          userId,
        ]
      );


    if (
      existing.rows.length > 0
    ) {
      throw createServiceError(
        "This user is already a member of the conversation.",
        409
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Add member
    |--------------------------------------------------------------------------
    */

    const result =
      await client.query(
        `
        INSERT INTO conversation_members (
          conversation_id,
          user_id
        )

        VALUES (
          $1,
          $2
        )

        RETURNING
          id,
          conversation_id,
          user_id,
          joined_at,
          last_read_at
        `,
        [
          conversationId,
          userId,
        ]
      );


    /*
    |--------------------------------------------------------------------------
    | Update conversation
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      UPDATE conversations

      SET updated_at = NOW()

      WHERE id = $1
        AND company_id = $2
      `,
      [
        conversationId,
        companyId,
      ]
    );


    await client.query(
      "COMMIT"
    );


    /*
    |--------------------------------------------------------------------------
    | Return member with user details
    |--------------------------------------------------------------------------
    */

    const memberResult =
      await pool.query(
        `
        SELECT
          cm.id,
          cm.conversation_id,
          cm.user_id,
          cm.joined_at,
          cm.last_read_at,

          u.first_name,
          u.last_name,
          u.email,
          u.avatar_url,
          u.is_active

        FROM conversation_members cm

        INNER JOIN users u
          ON u.id = cm.user_id

        WHERE cm.id = $1

        LIMIT 1
        `,
        [
          result.rows[0].id,
        ]
      );


    return memberResult.rows[0];
  } catch (error) {
    await client.query(
      "ROLLBACK"
    );

    throw error;
  } finally {
    client.release();
  }
}


/* =========================================================
   REMOVE CONVERSATION MEMBER
========================================================= */

export async function removeConversationMember({
  conversationId,
  companyId,
  requesterId,
  userId,
}) {
  const client =
    await pool.connect();


  try {
    await client.query(
      "BEGIN"
    );


    /*
    |--------------------------------------------------------------------------
    | Verify requester access
    |--------------------------------------------------------------------------
    */

    const conversation =
      await assertConversationAccess(
        client,
        {
          conversationId,
          companyId,
          userId:
            requesterId,
        }
      );


    /*
    |--------------------------------------------------------------------------
    | Only group conversations can remove members.
    |--------------------------------------------------------------------------
    */

    if (
      !conversation.is_group
    ) {
      throw createServiceError(
        "Members cannot be removed from a direct conversation.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Find target member
    |--------------------------------------------------------------------------
    */

    const memberResult =
      await client.query(
        `
        SELECT
          cm.id,
          cm.user_id

        FROM conversation_members cm

        WHERE cm.conversation_id = $1
          AND cm.user_id = $2

        LIMIT 1
        `,
        [
          conversationId,
          userId,
        ]
      );


    if (
      memberResult.rows.length ===
      0
    ) {
      throw createServiceError(
        "Conversation member not found.",
        404
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Prevent removing the final member.
    |--------------------------------------------------------------------------
    */

    const countResult =
      await client.query(
        `
        SELECT
          COUNT(*)::INTEGER AS count

        FROM conversation_members

        WHERE conversation_id = $1
        `,
        [
          conversationId,
        ]
      );


    if (
      Number(
        countResult.rows[0].count
      ) <= 1
    ) {
      throw createServiceError(
        "A conversation must have at least one member.",
        400
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Remove member
    |--------------------------------------------------------------------------
    */

    const result =
      await client.query(
        `
        DELETE FROM conversation_members

        WHERE conversation_id = $1
          AND user_id = $2

        RETURNING
          id,
          conversation_id,
          user_id,
          joined_at,
          last_read_at
        `,
        [
          conversationId,
          userId,
        ]
      );


    /*
    |--------------------------------------------------------------------------
    | Update conversation
    |--------------------------------------------------------------------------
    */

    await client.query(
      `
      UPDATE conversations

      SET updated_at = NOW()

      WHERE id = $1
        AND company_id = $2
      `,
      [
        conversationId,
        companyId,
      ]
    );


    await client.query(
      "COMMIT"
    );


    return result.rows[0];
  } catch (error) {
    await client.query(
      "ROLLBACK"
    );

    throw error;
  } finally {
    client.release();
  }
}


/* =========================================================
   GET UNREAD MESSAGE COUNT
========================================================= */

export async function getUnreadMessageCount({
  companyId,
  userId,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify company membership
  |--------------------------------------------------------------------------
  */

  await assertCompanyUser(
    pool,
    {
      companyId,
      userId,
    }
  );


  const result =
    await pool.query(
      `
      SELECT
        COUNT(*)::INTEGER AS unread_count

      FROM messages m

      INNER JOIN conversations c
        ON c.id = m.conversation_id

      INNER JOIN conversation_members cm
        ON cm.conversation_id = c.id
        AND cm.user_id = $2

      WHERE c.company_id = $1
        AND m.sender_id <> $2
        AND m.created_at >
          COALESCE(
            cm.last_read_at,
            TIMESTAMPTZ 'epoch'
          )
      `,
      [
        companyId,
        userId,
      ]
    );


  return Number(
    result.rows[0]?.unread_count ||
      0
  );
}