import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../../../../src/application/shared/application-error.js';
import type { JsonValue } from '../../../../src/domain/levels/json.js';
import {
  arrayField,
  nullableTextField,
  numberField,
  objectBody,
  textField,
} from '../../../../src/interface-adapters/http/json-body.js';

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

describe('nullableTextField', () => {
  it.each([
    { body: { levelId: 'fit-3' }, expected: 'fit-3' },
    { body: { levelId: null }, expected: null },
    { body: {}, expected: null },
  ])('should_return_$expected_when_the_body_is_$body', ({ body, expected }) => {
    // Arrange
    const fields = body;

    // Act
    const value = nullableTextField(fields, 'levelId');

    // Assert
    expect(value).toBe(expected);
  });

  it('should_throw_invalid_input_when_the_field_is_a_number', () => {
    // Arrange
    const body = { levelId: 3 };

    // Act
    const act = (): void => {
      nullableTextField(body, 'levelId', '"marks[0].levelId"');
    };

    // Assert
    expect(act).toThrow('Invalid input: "marks[0].levelId" must be text or null.');
  });
});

describe('numberField', () => {
  it('should_return_the_number_when_the_field_is_a_number', () => {
    // Arrange
    const body = { score: 900 };

    // Act
    const value = numberField(body, 'score');

    // Assert
    expect(value).toBe(900);
  });

  it.each<JsonValue>(['900', null, true, [1]])(
    'should_throw_invalid_input_when_the_field_is_%j',
    (value) => {
      // Arrange
      const body = { score: value };

      // Act
      const act = (): void => {
        numberField(body, 'score');
      };

      // Assert
      expect(act).toThrow('Invalid input: "score" must be a number.');
    },
  );
});

describe('arrayField', () => {
  it('should_return_the_list_when_the_field_is_a_list', () => {
    // Arrange
    const body = { marks: [1, 2] };

    // Act
    const value = arrayField(body, 'marks');

    // Assert
    expect(value).toEqual([1, 2]);
  });

  it.each<JsonValue>([{}, null, 'a', 1])(
    'should_throw_invalid_input_when_the_field_is_%j',
    (value) => {
      // Arrange
      const body = { marks: value };

      // Act
      const act = (): void => {
        arrayField(body, 'marks');
      };

      // Assert
      expect(act).toThrow('Invalid input: "marks" must be a list.');
    },
  );
});
