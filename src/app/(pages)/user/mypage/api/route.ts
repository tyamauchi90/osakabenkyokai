import { Timestamp } from "firebase/firestore";
import { NextRequest, NextResponse } from "next/server";
import { firebaseAdmin } from "../../../../../firebase/admin";
import { errorResponse, requireUser } from "../../../../../firebase/serverAuth";

type DocType = {
  eventDate: Timestamp;
  userId: string;
  userName: string;
  applyDate: Timestamp;
  isPaid: boolean;
};

export async function GET(req: NextRequest) {
  try {
    const decodedToken = await requireUser(req);
    const userId = decodedToken.uid;

    // Firestoreのクエリを実行
    const postsRef = firebaseAdmin.firestore().collection("posts");
    const postsSnapshot = await postsRef.get();

    const applicationsArray: DocType[] = [];

    for (const postDoc of postsSnapshot.docs) {
      const applicationsRef = postDoc.ref.collection("applications");
      const userApplicationSnapshot = await applicationsRef
        .where("userId", "==", userId)
        .get();

      if (!userApplicationSnapshot.empty) {
        userApplicationSnapshot.forEach((applicationData: any) => {
          applicationsArray.push({
            ...(applicationData.data() as DocType),
          });
        });
      }
    }

    return new Response(JSON.stringify({ applicationsArray }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

// キャンセル
export async function DELETE(req: NextRequest) {
  try {
    const decodedToken = await requireUser(req);
    const userId = decodedToken.uid;

    const request = await req.json();
    const { postId } = request;

    if (typeof postId !== "string" || !postId.trim()) {
      return NextResponse.json(
        { error: "有効なpostIdを指定してください。" },
        { status: 400 }
      );
    }

    const postRef = firebaseAdmin
      .firestore()
      .collection("posts")
      .doc(postId.trim());
    const appsSnapshot = await postRef
      .collection("applications")
      .where("userId", "==", userId)
      .get();

    // キャンセル処理
    if (!appsSnapshot.empty) {
      await Promise.all(appsSnapshot.docs.map((doc: any) => doc.ref.delete()));
    }
    return NextResponse.json({
      message: "Reservation cancelled successfully.",
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
