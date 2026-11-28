import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcryptjs from "bcryptjs";

vi.mock("../src/models/user.model.js", () => ({
  UserModel: { findOne: vi.fn(), create: vi.fn() },
}));

import { app } from "../src/app.js";
import { UserModel } from "../src/models/user.model.js";

const findOne = vi.mocked(UserModel.findOne);

describe("POST /auth/login", () => {
  beforeEach(() => {
    process.env.ACCESS_TOKEN_SECRET = "segredo";
    process.env.TOKEN_EXPIRATION = "1d";
    vi.clearAllMocks();
  });

  it("deve retornar 401 quando a senha está errada", async () => {
    const passwordHash = await bcryptjs.hash("senha-correta", 10);
    const user = {
      _id: { toString: () => "abc123" },
      name: "Samuel",
      email: "samuel@email.com",
      password: passwordHash,
      role: "USER",
    };
    const select = vi.fn().mockResolvedValue(user);
    findOne.mockReturnValue({ select } as never);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "samuel@email.com", password: "errada" });

    expect(findOne).toHaveBeenCalledWith({ email: "samuel@email.com" });
    expect(select).toHaveBeenCalledWith("+password");
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Email ou senha inválidos!");
  });

  it("deve autenticar e definir o cookie de sessão", async () => {
    const passwordHash = await bcryptjs.hash("senha-correta", 10);
    const user = {
      _id: { toString: () => "abc123" },
      name: "Samuel",
      email: "samuel@email.com",
      password: passwordHash,
      role: "USER",
    };
    const select = vi.fn().mockResolvedValue(user);
    findOne.mockReturnValue({ select } as never);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "SAMUEL@EMAIL.COM", password: "senha-correta" });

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
    expect(findOne).toHaveBeenCalledWith({ email: "samuel@email.com" });
    expect(select).toHaveBeenCalledWith("+password");
    expect(response.headers["set-cookie"]?.[0]).toContain("token=");
  });
});