import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IArtifact {
  title: string;
  url: string;
  kind: 'link' | 'image' | 'file' | 'video' | 'code';
  description?: string;
  label?: string;  
  category?: 'project' | 'certificate' | 'volunteer';
}

export interface IPortfolio extends Document {
  owner: Types.ObjectId;
  title: string;
  summary?: string;
  skills: string[];
  tags: string[];
  slug: string;
  isPublic: boolean;
  artifacts: IArtifact[];
}

const ArtifactSchema = new Schema<IArtifact>({
  title: { type: String, required: true },
  url: { type: String, required: true },
  kind: { type: String, enum: ['link','image','file','video','code'], default: 'link' },
  description: String,
  label: String,
  category: { type: String, enum: ['project','certificate','volunteer'], default: undefined }
}, { _id: false });

const PortfolioSchema = new Schema<IPortfolio>({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  summary: String,
  skills: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  isPublic: { type: Boolean, default: false },
  artifacts: { type: [ArtifactSchema], default: [] }
}, { timestamps: true });

export const Portfolio = mongoose.model<IPortfolio>('Portfolio', PortfolioSchema);
