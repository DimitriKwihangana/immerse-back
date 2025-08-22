import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISupportTicket extends Document {
  user: Types.ObjectId;
  subject: string;
  message: string;
  status: 'open' | 'closed';
}

const SupportTicketSchema = new Schema<ISupportTicket>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['open', 'closed'], default: 'open' }
}, { timestamps: true });

export const SupportTicket = mongoose.model<ISupportTicket>('SupportTicket', SupportTicketSchema);
