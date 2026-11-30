export class VeiculoServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode = 409
  ) {
    super(message);
    this.name = 'VeiculoServiceError';
  }
}
