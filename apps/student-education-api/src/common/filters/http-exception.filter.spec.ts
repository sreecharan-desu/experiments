import { BadRequestException, Logger } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function run(exception: unknown) {
  const send = jest.fn();
  const status = jest.fn().mockReturnValue({ send });
  const host: any = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/api/v1/x' }),
    }),
  };
  new HttpExceptionFilter().catch(exception, host);
  return { status, body: send.mock.calls[0][0] };
}

describe('HttpExceptionFilter', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('keeps status and validation messages of HttpExceptions', () => {
    const { status, body } = run(new BadRequestException(['a must be set']));
    expect(status).toHaveBeenCalledWith(400);
    expect(body).toMatchObject({ statusCode: 400, message: ['a must be set'], path: '/api/v1/x' });
  });

  it('hides internals of unexpected errors outside development', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const { status, body } = run(new Error('connect ECONNREFUSED 10.0.0.5:5432'));
      expect(status).toHaveBeenCalledWith(500);
      expect(body.message).toBe('Internal server error');
    } finally {
      process.env.NODE_ENV = prev;
    }
  });
});
