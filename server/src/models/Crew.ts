
import mongoose, { Schema, Document } from 'mongoose';

// Roles available inside a crew
export type CrewRole = 'admin' | 'member';

// Structure of an individual crew member
interface ICrewMember {
  userId: string;
  role: CrewRole;
  joinedAt: Date;
}

// Structure of a crew document
export interface ICrew extends Document {
  name: string;
  inviteCode: string;
  createdBy: string;
  members: ICrewMember[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Schema for individual members
const crewMemberSchema = new Schema<ICrewMember>(
  {
    userId: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// Main Crew schema
const crewSchema = new Schema<ICrew>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    createdBy: {
      type: String,
      required: true,
    },
    members: {
      type: [crewMemberSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create and export the model
const Crew = mongoose.model<ICrew>('Crew', crewSchema);

export default Crew;
