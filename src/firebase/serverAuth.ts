import { DecodedIdToken } from "firebase-admin/auth";
import { NextResponse } from "next/server";
import { firebaseAdmin } from "./admin";

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireUser(req: Request): Promise<DecodedIdToken> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new HttpError(401, "認証が必要です");
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new HttpError(401, "認証が必要です");
  }

  try {
    return await firebaseAdmin.auth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, "認証が必要です");
  }
}

export async function requireAdmin(req: Request): Promise<DecodedIdToken> {
  const decodedToken = await requireUser(req);
  const userDoc = await firebaseAdmin
    .firestore()
    .collection("users")
    .doc(decodedToken.uid)
    .get();
  const role = userDoc.data()?.role;

  if (role !== "admin" && role !== "master") {
    throw new HttpError(403, "権限がありません");
  }

  return decodedToken;
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("Server error:", error);
  return NextResponse.json(
    { error: "サーバーエラーが発生しました" },
    { status: 500 }
  );
}
