import pool from "../config/database.js";

import {
  loginUser,
  registerCompanyOwner,
} from "../services/authService.js";


/* =========================================================
   REGISTER
========================================================= */

export async function register(
  req,
  res
) {
  try {
    const {
      companyName,
      companyEmail,
      companyPhone,
      companyAddress,
      firstName,
      lastName,
      email,
      phone,
      password,
    } = req.body;


    /* -------------------------------------------------------
       REQUIRED FIELDS
    ------------------------------------------------------- */

    const requiredFields = {
      companyName,
      firstName,
      lastName,
      email,
      password,
    };


    const missingFields =
      Object.entries(
        requiredFields
      )
        .filter(
          ([, value]) =>
            !value ||
            !String(value).trim()
        )
        .map(
          ([field]) =>
            field
        );


    if (
      missingFields.length
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Required registration fields are missing.",

        fields:
          missingFields,
      });
    }


    /* -------------------------------------------------------
       PASSWORD VALIDATION
    ------------------------------------------------------- */

    if (
      String(password).length <
      8
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Password must be at least 8 characters long.",
      });
    }


    /* -------------------------------------------------------
       EMAIL VALIDATION
    ------------------------------------------------------- */

    const normalizedEmail =
      String(email)
        .trim()
        .toLowerCase();


    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if (
      !emailPattern.test(
        normalizedEmail
      )
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Please provide a valid email address.",
      });
    }


    /* -------------------------------------------------------
       REGISTER
    ------------------------------------------------------- */

    const result =
      await registerCompanyOwner({
        companyName,

        companyEmail,

        companyPhone,

        companyAddress,

        firstName,

        lastName,

        email:
          normalizedEmail,

        phone,

        password,
      });


    return res.status(201).json({
      success: true,

      message:
        "Company account created successfully.",

      data:
        result,
    });
  } catch (error) {
    console.error(
      "Registration error:",
      error
    );


    if (
      error.statusCode
    ) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,
      });
    }


    return res.status(500).json({
      success: false,

      message:
        "Unable to create the company account.",
    });
  }
}


/* =========================================================
   LOGIN
========================================================= */

export async function login(
  req,
  res
) {
  try {
    const {
      email,
      password,
    } = req.body;


    /* -------------------------------------------------------
       VALIDATE EMAIL
    ------------------------------------------------------- */

    if (
      !email ||
      !String(email).trim()
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Email is required.",
      });
    }


    /* -------------------------------------------------------
       VALIDATE PASSWORD
    ------------------------------------------------------- */

    if (!password) {
      return res.status(400).json({
        success: false,

        message:
          "Password is required.",
      });
    }


    const normalizedEmail =
      String(email)
        .trim()
        .toLowerCase();


    /* -------------------------------------------------------
       AUTHENTICATE
    ------------------------------------------------------- */

    const result =
      await loginUser({
        email:
          normalizedEmail,

        password,
      });


    return res.status(200).json({
      success: true,

      message:
        "Login successful.",

      data:
        result,
    });
  } catch (error) {
    console.error(
      "Login error:",
      error
    );


    if (
      error.statusCode
    ) {
      return res.status(
        error.statusCode
      ).json({
        success: false,

        message:
          error.message,
      });
    }


    return res.status(500).json({
      success: false,

      message:
        "Unable to log in.",
    });
  }
}


/* =========================================================
   CURRENT USER
========================================================= */

export async function getCurrentUser(
  req,
  res
) {
  try {
    if (
      !req.user?.id ||
      !req.user?.companyId
    ) {
      return res.status(401).json({
        success: false,

        message:
          "Authenticated account information is incomplete.",

        code:
          "INVALID_AUTH_CONTEXT",
      });
    }


    const result =
      await pool.query(
        `
          SELECT
            u.id,
            u.first_name,
            u.last_name,
            u.email,
            u.phone,
            u.job_title,
            u.avatar_url,
            u.is_active,
            u.created_at,

            c.id AS company_id,
            c.name AS company_name,
            c.email AS company_email,
            c.phone AS company_phone,
            c.address AS company_address,

            r.id AS role_id,
            r.name AS role_name,
            r.description AS role_description

          FROM users u

          INNER JOIN company_members cm
            ON cm.user_id = u.id

          INNER JOIN companies c
            ON c.id = cm.company_id

          INNER JOIN roles r
            ON r.id = cm.role_id

          WHERE u.id = $1

            AND c.id = $2

          LIMIT 1
        `,
        [
          req.user.id,
          req.user.companyId,
        ]
      );


    if (
      result.rows.length ===
      0
    ) {
      return res.status(404).json({
        success: false,

        message:
          "Authenticated user was not found.",

        code:
          "ACCOUNT_NOT_FOUND",
      });
    }


    const account =
      result.rows[0];


    if (
      !account.is_active
    ) {
      return res.status(403).json({
        success: false,

        message:
          "This account has been deactivated.",

        code:
          "ACCOUNT_DEACTIVATED",
      });
    }


    const roleName =
      String(
        account.role_name || ""
      )
        .trim()
        .toLowerCase();


    return res.status(200).json({
      success: true,

      data: {
        user: {
          id:
            account.id,

          first_name:
            account.first_name,

          last_name:
            account.last_name,

          email:
            account.email,

          phone:
            account.phone,

          job_title:
            account.job_title,

          avatar_url:
            account.avatar_url,

          is_active:
            account.is_active,

          created_at:
            account.created_at,
        },

        company: {
          id:
            account.company_id,

          name:
            account.company_name,

          email:
            account.company_email,

          phone:
            account.company_phone,

          address:
            account.company_address,
        },

        role: {
          id:
            account.role_id,

          name:
            roleName,

          description:
            account.role_description,
        },
      },
    });
  } catch (error) {
    console.error(
      "Get current user error:",
      error
    );


    return res.status(500).json({
      success: false,

      message:
        "Unable to retrieve authenticated user.",
    });
  }
}