export class HealthService {
  static getStatus(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
