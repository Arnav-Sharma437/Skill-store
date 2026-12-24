import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAnalyticsItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
}

export interface IAnalyticsEvent extends Document {
  eventType: "add_to_cart" | "cart_visit" | "checkout_click";
  visitorId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  items: IAnalyticsItem[];
  cartTotal: number;
  paymentMode?: string;
  city?: string;
  state?: string;
  createdAt: Date;
}

const AnalyticsItemSchema = new Schema<IAnalyticsItem>(
  {
    productId: { type: String, default: "" },
    title: { type: String, default: "" },
    price: { type: Number, default: 0 },
    quantity: { type: Number, default: 1 },
  },
  { _id: false }
);

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    eventType: {
      type: String,
      enum: ["add_to_cart", "cart_visit", "checkout_click"],
      required: true,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
      index: true,
    },
    userName: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    userPhone: { type: String, default: "" },
    items: { type: [AnalyticsItemSchema], default: [] },
    cartTotal: { type: Number, default: 0 },
    paymentMode: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
  },
  { timestamps: true }
);

const AnalyticsEvent: Model<IAnalyticsEvent> =
  mongoose.models.AnalyticsEvent ||
  mongoose.model<IAnalyticsEvent>("AnalyticsEvent", AnalyticsEventSchema);

export default AnalyticsEvent;
