import { User } from "../model/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Job } from "../model/job.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const addjobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "recruiter") {
    const {
      title,
      description,
      location,
      salary,
      company,
      skillrequired,
      jobtype,
    } = req.body;

    const existingJob = await Job.findOne({
      $and: [{ title }, { company }],
    });

    if (existingJob) {
      throw new ApiError(409, "This job already exists of this company");
    }

    const job = await Job.create({
      title,
      description,
      location,
      salary,
      company,
      skillrequired,
      jobtype,
      recruiter: user._id,
    });
    const createdJob = await Job.findById(job._id);

    if (!createdJob) {
      console.log(500, "Something went wrong while creating job");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, createdJob, "Job added Successfully"));

    console.log("HIHIHIHIHIHIHIIHIHI");
  } else {
    throw new ApiError(403, "Only recruiter can add job post");
  }
});

const viewjobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "recruiter") {
    const alljobs = await Job.find({ recruiter: user._id });

    return res.status(200).json(new ApiResponse(200, alljobs));
  } else if (user.role == "admin") {
    const alljoba = await Job.find();

    return res.status(200).json(new ApiResponse(200, alljoba));
  } else {
    throw new ApiError(409, "Not able to fetch your job");
  }
});

const updateJobTitle = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "recruiter") {
    const { title, newtitle } = req.body;
    const jobs = await Job.findOne({ title: title });
    console.log(jobs);
    if (!jobs) {
      throw new ApiError("No job found with that title");
    }
    let jobrecruiterid = await jobs.recruiter;
    let recruiterid = await user._id;
    const a = String(jobrecruiterid);
    const b = String(recruiterid);
    if (a == b) {
      const job = await Job.findByIdAndUpdate(
        jobs._id,
        {
          $set: { title: newtitle },
        },
        {
          returnDocument: "after",
        },
      );
      return res
        .status(200)
        .json(new ApiResponse(200, { job }, "New Title Updated Successfully"));
    } else {
      throw new ApiError(409, "You are not the owner of this job");
    }
  } else {
    throw new ApiError(409, "Not able to change title");
  }
});

const deleteJob = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "admin") {
    const { title } = req.params;
    const jobs = await Job.findOneAndDelete({ title: title });

    if (!jobs) {
      throw new ApiError("No job found with that title");
    }
    await User.updateMany(
      { applied: jobs._id },
      { $pull: { applied: jobs._id } },
    );
    return res
      .status(200)
      .json(new ApiResponse(200, "Job Deleted Successfully"));
  } else if (user.role == "recruiter") {
    const { title } = req.params;
    const jobr = await Job.findOne({ title: title });

    if (!jobr) {
      throw new ApiError("No job found with that title");
    }

    if (String(jobr.recruiter) != String(user._id)) {
      throw new ApiError(409, "You can only delete jobs you posted");
    }

    await User.updateMany(
      { applied: jobr._id },
      { $pull: { applied: jobr._id } },
    );
    await Job.findByIdAndDelete(jobr._id);
    return res
      .status(200)
      .json(new ApiResponse(200, "Job Deleted Successfully"));
  } else {
    throw new ApiError(
      409,
      "Not able to delete job // ONLY RECRUITER OR ADMIN ARE ABLE TO ",
    );
  }
});

export { addjobs, viewjobs, updateJobTitle, deleteJob };
