import mongoose, { model, Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const jobSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    salary: {
      type: Number,
      required: true,
    },
    company: {
      type: String,
      required: true,
    },
    recruiter: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    skillrequired: {
      type: String,
      required: true,
    },
    jobtype: {
      type: String,
      enum: ["Full Time", "Internship"],
      required: true,
    },
    applications: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true },
);

jobSchema.plugin(mongooseAggregatePaginate);

export const Job = mongoose.model("Job", jobSchema);
