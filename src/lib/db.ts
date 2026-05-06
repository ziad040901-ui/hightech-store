// In-memory user storage (replace with database in production)
export const users: Array<{
  id: string;
  name: string;
  email: string;
  password: string;
}> = [
  {
    id: "1",
    name: "Demo User",
    email: "demo@example.com",
    password: "password",
  },
];

export function findUserByEmail(email: string) {
  return users.find((user) => user.email === email);
}

export function createUser(name: string, email: string, password: string) {
  const newUser = {
    id: Math.random().toString(36).substr(2, 9),
    name,
    email,
    password,
  };
  users.push(newUser);
  return newUser;
}
