import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { firebaseAdmin } from "../../../../../firebase/admin";
import {
  errorResponse,
  requireUser,
} from "../../../../../firebase/serverAuth";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

const checkoutSchema = z.object({
  postId: z.string().trim().min(1),
  userName: z.string().trim().min(1).max(50),
});

export async function POST(req: Request) {
  try {
    const decodedToken = await requireUser(req);
    const userId = decodedToken.uid;

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "入力内容が不正です。" },
        { status: 400 }
      );
    }

    const { postId, userName } = parsed.data;
    const postSnapshot = await firebaseAdmin
      .firestore()
      .collection("posts")
      .doc(postId)
      .get();

    if (!postSnapshot.exists) {
      return NextResponse.json(
        { error: "対象のイベントが見つかりません。" },
        { status: 404 }
      );
    }

    // チェックアウトセッション作成
    const checkoutSession = await stripe.checkout.sessions.create({
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/cancel`,
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price: process.env.NEXT_PUBLIC_STRIPE_PRODUCT_KEY,
          quantity: 1,
        },
      ],
      payment_intent_data: {
        metadata: {
          postId,
          userId,
          userName,
        },
      },
    });

    return NextResponse.json(
      { sessionId: checkoutSession.id },
      { status: 200 }
    );
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
