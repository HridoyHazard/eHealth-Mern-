import bcrypt from "bcryptjs";

// Note: passwords are hashed here; the User model hook only hashes when the
// password field is modified, so pre-hashed values are stored as-is.
// These accounts are pre-verified so the seeder produces a usable demo app.
const users = [
  {
    name: "Admin User",
    email: "admin@email.com",
    password: bcrypt.hashSync("123456", 10),
    isAdmin: true,
    isVerified: true,
  },
  {
    name: "John Doe",
    email: "john@email.com",
    password: bcrypt.hashSync("123456", 10),
    isVerified: true,
  },
  {
    name: "Jane Doe",
    email: "jane@email.com",
    password: bcrypt.hashSync("123456", 10),
    isVerified: true,
  },
];

export default users;
