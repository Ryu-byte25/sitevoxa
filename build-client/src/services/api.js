
import axios from "axios";
import { cacheResponse, getCachedResponse, queueFailedMutation, shouldQueueMutation } from "@/offline/apiOffline";


/*
|--------------------------------------------------------------------------
| BUILDSYNC API CLIENT
|--------------------------------------------------------------------------
|
| FRONTEND
|
| Central Axios instance for normal SiteVoxa API requests.
|
| Responsibilities:
|
| - Configure API base URL
| - Attach SiteVoxa JWT
| - Support JSON API requests
| - Support multipart/form-data uploads
| - Never automatically destroy authentication state
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| API BASE URL
|--------------------------------------------------------------------------
*/

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";


/*
|--------------------------------------------------------------------------
| AUTH TOKEN STORAGE KEY
|--------------------------------------------------------------------------
*/

export const AUTH_TOKEN_KEY =
  "buildsync-token";


/*
|--------------------------------------------------------------------------
| AUTH TOKEN HELPERS
|--------------------------------------------------------------------------
*/

export function getAuthToken() {
  try {
    return localStorage.getItem(
      AUTH_TOKEN_KEY
    );
  } catch (error) {
    console.error(
      "Unable to read SiteVoxa authentication token:",
      error
    );

    return null;
  }
}


export function setAuthToken(token) {
  if (!token) {
    return false;
  }

  try {
    localStorage.setItem(
      AUTH_TOKEN_KEY,
      token
    );

    return true;
  } catch (error) {
    console.error(
      "Unable to store SiteVoxa authentication token:",
      error
    );

    return false;
  }
}


export function clearAuthToken() {
  try {
    localStorage.removeItem(
      AUTH_TOKEN_KEY
    );

    return true;
  } catch (error) {
    console.error(
      "Unable to clear SiteVoxa authentication token:",
      error
    );

    return false;
  }
}


/*
|--------------------------------------------------------------------------
| AXIOS INSTANCE
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| Do NOT globally force Content-Type to application/json here.
|
| Axios will automatically determine the correct content type based on
| the request body.
|
| For JSON:
|
|   Axios sends application/json.
|
| For FormData:
|
|   Axios/browser sends multipart/form-data with the required boundary.
|
|--------------------------------------------------------------------------
*/

const api = axios.create({
  baseURL:
    API_BASE_URL,

  timeout:
    30000,

  headers: {
    Accept:
      "application/json",
  },
});


/*
|--------------------------------------------------------------------------
| REQUEST INTERCEPTOR
|--------------------------------------------------------------------------
|
| Responsibilities:
|
| 1. Attach the SiteVoxa JWT.
| 2. Ensure FormData requests are allowed to generate their own
|    multipart Content-Type boundary.
|
|--------------------------------------------------------------------------
*/

api.interceptors.request.use(
  (config) => {
    const token =
      getAuthToken();


    /*
    |--------------------------------------------------------------------------
    | AUTHORIZATION
    |--------------------------------------------------------------------------
    */

    if (token) {
      config.headers =
        config.headers || {};

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    // Fail fast while offline so the response interceptor can serve cache
    // or queue the mutation instead of waiting for the normal API timeout.
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      config.timeout = Math.min(Number(config.timeout || 30000), 1000);
    }


    /*
    |--------------------------------------------------------------------------
    | FORM DATA
    |--------------------------------------------------------------------------
    |
    | If the request body is FormData, NEVER force:
    |
    | Content-Type: application/json
    |
    | and NEVER manually set:
    |
    | multipart/form-data
    |
    | The browser/Axios must generate:
    |
    | multipart/form-data; boundary=----------------...
    |
    | Multer requires that boundary to correctly parse req.file.
    |
    |--------------------------------------------------------------------------
    */

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      if (
        config.headers &&
        typeof config.headers.delete === "function"
      ) {
        config.headers.delete(
          "Content-Type"
        );
      } else if (
        config.headers
      ) {
        delete config.headers[
          "Content-Type"
        ];

        delete config.headers[
          "content-type"
        ];
      }
    }


    return config;
  },

  (error) => {
    return Promise.reject(
      error
    );
  }
);


/*
|--------------------------------------------------------------------------
| RESPONSE INTERCEPTOR
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| This interceptor NEVER:
|
| - removes buildsync-token
| - redirects to login
| - logs the user out
|
| Authentication state is controlled by AuthContext/authentication
| logic, not by a generic API failure.
|
|--------------------------------------------------------------------------
*/

api.interceptors.response.use(
  async (response) => {
    if (String(response.config?.method || "get").toLowerCase() === "get" && response.status >= 200 && response.status < 300) {
      try { await cacheResponse(response.config, response); } catch (cacheError) { console.warn("SiteVoxa could not cache API response:", cacheError); }
    }
    return response;
  },

  async (error) => {
    const config = error?.config;
    const method = String(config?.method || "get").toLowerCase();
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    const networkFailure = !error?.response && (offline || ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"].includes(error?.code));

    if (config && method === "get" && networkFailure) {
      try {
        const cached = await getCachedResponse(config);
        if (cached) return cached;
      } catch (cacheError) { console.warn("SiteVoxa offline cache lookup failed:", cacheError); }
    }

    // Queue only when the browser explicitly reports offline. A timeout or ambiguous
    // network error may mean the server already committed the write; replaying it
    // could create a duplicate without server-side idempotency.
    if (config && offline && networkFailure && method !== "get" && shouldQueueMutation(config)) {
      try { return await queueFailedMutation(config, error); }
      catch (queueError) { console.error("SiteVoxa could not queue offline change:", queueError); }
    }

    return Promise.reject(error);
  }
);


/*
|--------------------------------------------------------------------------
| EXPORTS
|--------------------------------------------------------------------------
*/

export {
  API_BASE_URL,
};


export default api;
