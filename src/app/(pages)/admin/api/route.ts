import { Timestamp } from "firebase/firestore";
import { NextRequest } from "next/server";
import { firebaseAdmin } from "../../../../firebase/admin";
import { errorResponse, requireAdmin } from "../../../../firebase/serverAuth";

type DocType = {
  eventDate: Timestamp;
  userId: string;
  userName: string;
  applyDate: Timestamp;
  isPaid: boolean;
};

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);

    // Firestoreのクエリを実行
    const postsRef = firebaseAdmin.firestore().collection("posts");
    const postsSnapshot = await postsRef.get();

    const applicationsArray: DocType[] = [];

    for (const postDoc of postsSnapshot.docs) {
      const applicationsRef = postDoc.ref.collection("applications");
      const applicationSnapshot = await applicationsRef.get();

      if (!applicationSnapshot.empty) {
        applicationSnapshot.forEach((applicationData: any) => {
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
