import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../model/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Job } from "../model/job.model.js";
import { application } from "express";

const generateAccessandRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateaccesstoken();
    const refreshToken = user.generaterefreshtoken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while generating access and refresh token" + error,
    );
  }
};

const registerUser = asyncHandler(async (req, res) => {
  /*
  - ask fullname, emial, password, role, resume, bio
  - check nothing is empty 
  - check validation // unique or not 
  - user already exists 
  - check for resume if any seeker
  - upload resume to cloudinary
  - get url from the cloudinary 
  - create user object and save it to the database
  - remove password and refreshtoken from the response
  - check for user creation 
  - send response of user created 
  */

  const { fullname, email, password, role, bio, username } = req.body;

  if (
    [fullname, email, role, password, username].some(
      (field) => field?.trim() === "",
    )
  ) {
    throw new ApiError(400, "All fields are required");
  }
  if (role != "seeker" && role != "recruiter" && role != "admin") {
    throw new ApiError(
      400,
      "Please enter correct role : [seeker, recruiter, admin] ",
    );
  }

  console.log(fullname, email, password, role, bio, username);

  const existingUser = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (existingUser) {
    throw new ApiError(409, "User already exist with this mail address");
  }
  let resumeurl;

  if (role == "seeker") {
    const resumelocalpath = req.files?.resume[0]?.path;
    if (!resumelocalpath) {
      throw new ApiError(409, "Resume file is required");
    }
    console.log(resumelocalpath);
    resumeurl = await uploadOnCloudinary(resumelocalpath);
    if (!resumeurl) {
      throw new ApiError(409, "Resume file is not uploaded to cloudinary");
    }
  }
  let applied;
  let user;
  if (role == "seeker") {
    user = await User.create({
      fullname,
      email,
      username,
      password,
      role,
      resume: resumeurl.url,
      applied,
    });
  } else {
    user = await User.create({
      fullname,
      email,
      username,
      password,
      role,
      applied: undefined,
    });
  }
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );

  if (!createdUser) {
    console.log(500, "Something went wrong while creating user");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, createdUser, "User Registered Successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  if (!username && !email) {
    throw new ApiError(400, "Username required");
  }

  const user = await User.findOne({ $or: [{ username }, { email }] });

  if (!user) {
    throw new ApiError(404, "User not find");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Wrong Password");
  }
  const { accessToken, refreshToken } = await generateAccessandRefreshToken(
    user._id,
  );

  const loggedinUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );
  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accesstoken", accessToken, options)
    .cookie("refreshtoken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        { user: loggedinUser, accessToken, refreshToken },
        "User logged in seccessfully",
      ),
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: undefined,
      },
    },
    {
      new: true,
    },
  );
  const options = {
    httpOnly: true,
    secure: true,
  };
  return res
    .status(200)
    .clearCookie("refreshtoken", options)
    .clearCookie("accesstoken", options)
    .json(new ApiError(200, "User logged out successfully"));
});

const viewapplicants = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "recruiter" || user.role == "admin") {
    const allapplicants = await User.find({ role: "seeker" });

    return res.status(200).json(new ApiResponse(200, allapplicants));
  } else {
    throw new ApiError(409, "This job already exists of this company");
  }
});

const showjobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "seeker") {
    const alljobs = await Job.find();

    return res.status(200).json(new ApiResponse(200, alljobs));
  } else {
    throw new ApiError(409, "Error in fetching jobs from the database");
  }
});

const deleteuser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "admin") {
    const { username } = req.body;
    const deletedUser = await User.findOneAndDelete({ username: username });

    if (!deletedUser) {
      throw new ApiError("No user found with that full name");
    }
    await Job.updateMany(
      { applications: deletedUser._id },
      { $pull: { applications: deletedUser._id } },
    );
    return res
      .status(200)
      .json(new ApiResponse(200, "User Deleted Successfully"));
  } else if (user.role == "seeker") {
    const { username } = req.body;
    const users = await User.findOne({ username: username });
    if (!(user.username == users.username)) {
      throw new ApiError(409, "Only login seeker can delete their account");
    } else {
      await Job.updateMany(
        { applications: user._id },
        { $pull: { applications: user._id } },
      );

      await User.findOneAndDelete({ username: username });

      return res
        .status(200)
        .json(new ApiResponse(200, "User Deleted Successfully"));
    }
  } else {
    throw new ApiError(
      409,
      "Not able to delete User // ONLY SEEKER OR ADMIN ARE ABLE TO ",
    );
  }
});

const applyjob = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "seeker") {
    const { title, company } = req.body;
    const job = await Job.findOne({
      $and: [{ title: title }, { company: company }],
    });
    if (!job) {
      throw new ApiError(404, "No Job found");
    }
    const a = await User.findOne({
      $and: [{ _id: user._id }, { applied: job._id }],
    });
    if (a) {
      throw new ApiError(409, "You have already applied to this Job");
    }
    const users = await User.findByIdAndUpdate(
      user._id,
      {
        $push: { applied: job._id },
      },
      { returnDocument: "after" },
    );
    const jobs = await Job.findByIdAndUpdate(job._id, {
      $push: { applications: user._id },
    });
    return res
      .status(200)
      .json(new ApiResponse(200, { users }, "Applied to Job"));
  } else {
    throw new ApiError(401, "Only seeker can apply to Job");
  }
});

const appliedto = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "seeker") {
    if (user.applied == "") {
      throw new ApiError(404, "Seeker has not applied yet");
    } else {
      return res.status(200).json(new ApiResponse(200, user.applied));
    }
  } else {
    throw new ApiError(401, "Only Seeker can view his job view history");
  }
});

const userupdate = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }

  const { username, email } = req.body;
  const a = await User.findOne({ email: email });
  const b = await User.findOne({ username: username });
  console.log(a);
  if (!a) {
    if (!b) {
      const updateduser = await User.findByIdAndUpdate(
        user._id,
        {
          $set: { username: username, email: email },
        },
        {
          returnDocument: "after",
        },
      );
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { updateduser },
            "User username Updated Successfully",
          ),
        );
    }
  } else {
    throw new ApiError(405, "Not able to update your username");
  }
});

const admindashboard = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError("Please login");
  }
  if (user.role == "admin") {
    const { dash } = req.params;
    if (dash == "users") {
      const a = await User.find();
      return res.status(200).json(new ApiResponse(200, a));
    } else if (dash == "recruiter") {
      const a = await User.find({ role: "recruiter" });
      return res.status(200).json(new ApiResponse(200, a));
    } else if (dash == "seeker") {
      const a = await User.find({ role: "seeker" });
      return res.status(200).json(new ApiResponse(200, a));
    } else if (dash == "jobs") {
      const a = await Job.find();
      return res.status(200).json(new ApiResponse(200, a));
    } else {
      throw new ApiError(
        400,
        "Invalid response || Not able to fetch your request",
      );
    }
  } else {
    throw new ApiError(401, "Only admin can access dashboard");
  }
});

export {
  registerUser,
  loginUser,
  logoutUser,
  viewapplicants,
  showjobs,
  deleteuser,
  applyjob,
  appliedto,
  userupdate,
  admindashboard,
};
