import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { firebaseAdmin } from "../../../../../../../firebase/admin";
import {
  errorResponse,
  requireUser,
} from "../../../../../../../firebase/serverAuth";

const afterPaySchema = z.object({
  id: z.string().trim().min(1),
  userName: z.string().trim().min(1).max(50),
  overwrite: z.boolean().optional().default(false),
});

// POST : 仮予約
export async function POST(req: NextRequest) {
  try {
    const decodedToken = await requireUser(req);
    const userId = decodedToken.uid;

    const body = await req.json();
    const parsed = afterPaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "入力内容が不正です。" },
        { status: 400 }
      );
    }

    const { id, userName, overwrite } = parsed.data;
    const postRef = firebaseAdmin.firestore().collection("posts").doc(id);
    const postSnapshot = await postRef.get();

    if (!postSnapshot.exists) {
      return NextResponse.json(
        { error: "対象のイベントが見つかりません。" },
        { status: 404 }
      );
    }

    const appRef = postRef.collection("applications").doc(userId);
    const existing = await appRef.get();

    if (existing.exists && !overwrite) {
      return NextResponse.json(
        { error: "すでに予約されています。" },
        { status: 409 }
      );
    }

    const applicationData = {
      postId: id,
      eventDate: postSnapshot.data()?.eventDate ?? null,
      userId,
      userName,
      applyDate: firebaseAdmin.firestore.Timestamp.now(),
      isPaid: existing.data()?.isPaid === true,
    };

    await appRef.set(applicationData, { merge: true });

    return NextResponse.json(
      { message: "Form data received" },
      { status: 200 }
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
