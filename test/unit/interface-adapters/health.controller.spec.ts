import { describe, expect, it } from 'vitest';

import { HealthController } from '../../../src/interface-adapters/health.controller.js';

describe('HealthController', () => {
  it('should_report_ok_status_when_checked', () => {
    // Arrange
    const controller = new HealthController();

    // Act
    const response = controller.check();

    // Assert
    expect(response).toEqual({ status: 'ok' });
  });
});
