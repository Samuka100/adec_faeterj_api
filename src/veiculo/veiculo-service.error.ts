export class VeiculoServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VeiculoServiceError';
  }
}
