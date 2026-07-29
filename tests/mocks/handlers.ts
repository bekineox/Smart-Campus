import { http, HttpResponse } from 'msw';
export const handlers = [
  http.get('/api/issues', () => HttpResponse.json([{ id: '1', title: 'Test' }])),
  http.post('/api/issues', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ id: 'new', ...body }, { status: 201 });
  }),
];
