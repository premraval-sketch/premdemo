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
    const a = await User.findOne({ applied: job._id });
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
    return res
      .status(200)
      .json(new ApiResponse(200, { users }, "Applied to Job"));
  } else {
    throw new ApiError(401, "Only seeker can apply to Job");
  }
});