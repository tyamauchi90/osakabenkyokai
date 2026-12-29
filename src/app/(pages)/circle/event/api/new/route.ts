import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { firebaseAdmin } from "../../../../../../firebase/admin";
import {
  errorResponse,
  requireAdmin,
} from "../../../../../../firebase/serverAuth";

const newEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(10000),
  eventDate: z.coerce.date(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);

    const body = await req.json();
    const parsed = newEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "入力内容が不正です。" },
        { status: 400 }
      );
    }

    const { title, content, eventDate } = parsed.data;
    const postsCollectionRef = firebaseAdmin.firestore().collection("posts");

    const data = {
      title,
      eventDate: firebaseAdmin.firestore.Timestamp.fromDate(eventDate),
      content,
      updated_at: firebaseAdmin.firestore.Timestamp.now(),
    };

    const docRef = await postsCollectionRef.add(data);
    await docRef.update({ id: docRef.id });

    return NextResponse.json(
      {
        message: "ポスト処理が成功しました。",
        id: docRef.id,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
