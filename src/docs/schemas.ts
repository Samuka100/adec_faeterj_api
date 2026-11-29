import { IS_NOT_EMPTY } from "class-validator";
import { validationMetadatasToSchemas } from "class-validator-jsonschema";
import { UserRole } from "../enum/user-role.enum.js";
import "../veiculo/dto/create-veiculo.dto.js";
import "../auth/dto/login-user.dto.js";
import "../auth/dto/register-user.dto.js";

const dtoSchemas = validationMetadatasToSchemas({
  refPointerPrefix: "#/components/schemas/",
  additionalConverters: {
    [IS_NOT_EMPTY]: {},
  },
});

for (const schema of Object.values(dtoSchemas)) {
  schema.additionalProperties = false;
}

const responseSchemas = {
  User: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6b06226f979c75e08249bea1" },
      name: { type: "string", example: "Arnaldo" },
      email: { type: "string", example: "arnaldo@gmail.com" },
      role: { type: "string", enum: Object.values(UserRole) },
    },
  },
  Veiculo: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6b06226f979c75e08249bea1" },
      name: { type: "string", example: "Civic" },
      modelo: { type: "string", example: "EXL" },
      ano: { type: "string", format: "date-time" },
      cor: { type: "string", example: "preto" },
      tipo: { type: "string", example: "sedan" },
      placa: { type: "string", example: "abc1d23" },
      preco: { type: "number", example: 120000 },
    },
  },
  ApiError: {
    type: "object",
    properties: {
      success: { type: "boolean", enum: [false], example: false },
      message: { type: "string" },
      errors: {
        type: "array",
        items: { type: "string" },
      },
    },
  },
  ValidationError: {
    type: "object",
    properties: {
      success: { type: "boolean", enum: [false], example: false },
      message: { type: "string", example: "Erro de validação" },
      errors: {
        type: "array",
        items: { type: "string" },
        example: ["E-mail inválido", "A senha deve ter no mínimo 6 caracteres"],
      },
    },
  },
};

export const schemas = { ...dtoSchemas, ...responseSchemas };
