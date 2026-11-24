export function apiSuccess<T>(data: T, status = 200) {
  return Response.json({ success: true, data }, { status });
}

export function apiError(message: string, status = 400, code = "BAD_REQUEST") {
  return Response.json({ success: false, error: { code, message } }, { status });
}
