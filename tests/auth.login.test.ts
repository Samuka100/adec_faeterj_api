import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcryptjs from "bcryptjs";

vi.mock("../src/module/user.module.js", () => ({
  UserModel: { findOne: vi.fn(), create: vi.fn() },
}));

vi.mock("bcryptjs", () => ({
  default: { compare: vi.fn(), hash: vi.fn() },
}));

import { app } from "../src/app.js";
import { UserModel } from "../src/module/user.module.js";

describe("POST /auth/login", () => {
  beforeEach(() => {
    process.env.ACCESS_TOKEN_SECRET = "segredo";
    process.env.TOKEN_EXPIRATION = "1d";
    vi.clearAllMocks();
  });

  it("deve retornar 200 com senha correta", async () => {
    vi.mocked(UserModel.findOne).mockResolvedValue({
      _id: { toString: () => "abc123" },
      name: "Samuel",
      email: "samuel@email.com",
      password: "hash123",
      role: "USER",
    } as any);

    vi.mocked(bcryptjs.compare).mockResolvedValue(true as never);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "samuel@email.com", password: "hash123" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Login realizado com sucesso!",
      data: {
        _id: "abc123",
        name: "Samuel",
        email: "samuel@email.com",
        role: "USER",
      },
    });
    expect(response.headers["set-cookie"]?.[0]).toContain("token=");
  });
});