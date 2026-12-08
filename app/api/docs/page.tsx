"use client";
import dynamic from "next/dynamic";
import "swagger-ui-react/swagger-ui.css";

const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

/** GET /api/docs · Swagger UI sobre /api/openapi. */
export default function Documentacion() {
  return (
    <main style={{ background: "#fff", minHeight: "100vh", padding: 16 }}>
      <SwaggerUI
        url="/api/openapi"
        docExpansion="list"
        defaultModelsExpandDepth={-1}
      />
    </main>
  );
}
