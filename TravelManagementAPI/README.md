# API configuration

## Frontend URL and CORS

The frontend reads its API base URL from `NEXT_PUBLIC_API_URL`. Copy
`travel-management-frontend/.env.example` to `.env.local` and set the URL for
the environment you are using. The Codespaces form is:

```text
https://<codespace-name>-5117.<port-forwarding-domain>/api
```

Development CORS allows `http://localhost:3000`. When the API starts inside
Codespaces, it also derives the frontend origin for forwarded port 3000 from
`CODESPACE_NAME` and `GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`.

For other environments, set `Cors__AllowedOrigins__0` to the exact frontend
origin, such as `https://wanderly.example.com`. Add more origins with
`Cors__AllowedOrigins__1`, `Cors__AllowedOrigins__2`, and so on.

Restart the frontend after changing `.env.local`, and restart the API after
changing its CORS configuration.
