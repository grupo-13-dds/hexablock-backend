import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../../../../src/application/shared/application-error.js';
import type { JsonValue } from '../../../../src/domain/levels/json.js';
import { objectBody, textField } from '../../../../src/interface-adapters/http/json-body.js';

describe('objectBody', () => {
  it('should_return_the_object_when_the_body_is_a_json_object', () => {
    // Arrange
    const body: JsonValue = { email: 'ana@example.com' };

    // Act
    const fields = objectBody(body);

    // Assert
    expect(fields).toBe(body);
  });

  it.each<JsonValue>([null, [], ['a'], 'text', 3, true])(
    'should_throw_invalid_input_when_the_body_is_%j',
    (body) => {
      // Arrange
      const sent = body;

      // Act
      const act = (): void => {
        objectBody(sent);
      };

      // Assert
      expect(act).toThrow(InvalidInputError);
    },
  );
});

describe('textField', () => {
  it('should_return_the_text_when_the_field_is_text', () => {
    // Arrange
    const body = { email: 'ana@example.com' };

    // Act
    const value = textField(body, 'email');

    // Assert
    expect(value).toBe('ana@example.com');
  });

  it.each<JsonValue>([123, null, true, ['a'], { a: 'b' }])(
    'should_throw_invalid_input_when_the_field_is_%j',
    (value) => {
      // Arrange
      const body = { email: value };

      // Act
      const act = (): void => {
        textField(body, 'email');
      };

      // Assert
      expect(act).toThrow('Invalid input: "email" must be text.');
    },
  );

  it('should_throw_invalid_input_when_the_field_is_missing', () => {
    // Arrange
    const body = {};

    // Act
    const act = (): void => {
      textField(body, 'email');
    };

    // Assert
    expect(act).toThrow(InvalidInputError);
  });
});
