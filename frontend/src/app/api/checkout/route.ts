import { NextResponse } from 'next/server';
import Stripe from 'stripe';

// Initialize Stripe with your secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export async function POST(req: Request) {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'lkr',
          product_data: { name: 'Venue Booking' },
          unit_amount: 500000, // 5000.00 LKR
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_URL}/admin`,
      cancel_url: `${process.env.NEXT_PUBLIC_URL}/payment`,
    });

    // Return the session URL for the frontend to redirect to
    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe API Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}