const mongoose = require("mongoose");
const schema = mongoose.Schema;

const CategorySchema = new schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const CategoryModel = mongoose.model("category", CategorySchema);
module.exports = CategoryModel;
