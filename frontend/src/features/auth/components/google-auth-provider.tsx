"use client";

import React from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";

export function GoogleAuthProviderWrapper({
    children,
}: {
    children: React.ReactNode;
}) {
    const googleClientId: string =
        process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

    return (
        <GoogleOAuthProvider clientId={googleClientId}>
            {children}
        </GoogleOAuthProvider>
    );
}