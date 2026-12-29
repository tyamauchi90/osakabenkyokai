import { NextRequest, NextResponse } from "next/server";
import { firebaseAdmin } from "../../../../../../../firebase/admin";
import {
  errorResponse,
  requireUser,
} from "../../../../../../../firebase/serverAuth";

// POST : 予約の重複チェック
export async function POST(req: NextRequest) {
  try {
    const decodedToken = await requireUser(req);
    const userId = decodedToken.uid;

    const request = await req.json();
    const { id } = request;

    if (typeof id !== "string" || !id.trim()) {
      return NextResponse.json(
        { error: "IDが未定義です。" },
        { status: 400 }
      );
    }

    const postRef = firebaseAdmin.firestore().collection("posts").doc(id.trim());
    const applicationSnap = await postRef
      .collection("applications")
      .doc(userId)
      .get();

    return NextResponse.json(
      {
        message: "Form data received",
        exists: applicationSnap.exists,
        existingApplicationDocData: applicationSnap.exists
          ? applicationSnap.data()
          : undefined,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
