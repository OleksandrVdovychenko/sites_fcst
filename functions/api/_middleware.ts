// Діє на всі /api/* — захист на рівні коду, поруч із таким самим для /admin/*
// у functions/admin/_middleware.ts. Обидва використовують один checkAccess.
import type { PagesContext } from "../_lib/types";
import { checkAccess, type AccessEnv } from "../_lib/access";
import { GitHubError } from "./_lib/github";

export const onRequest = async (context: PagesContext<AccessEnv>): Promise<Response> => {
  const result = checkAccess(context.request, context.env);
  if (!result.ok) {
    return new Response(JSON.stringify({ error: result.message }), {
      status: result.status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
  context.data.userEmail = result.email;
  // Будь-який виняток у обробниках (напр. GitHub відповів 401/403 через прострочений
  // токен) інакше стає голим "500" без пояснень. Тут віддаємо зрозумілий JSON —
  // адмінка показує поле `error` у червоному блоці.
  try {
    return await context.next();
  } catch (err) {
    const status = err instanceof GitHubError ? err.status : 0;
    const detail = err instanceof Error ? err.message.slice(0, 300) : String(err);
    let message: string;
    if (status === 401 || status === 403) {
      message =
        "GitHub відхилив доступ (токен прострочений, відкликаний або без прав на запис у репозиторій). Оновіть GITHUB_TOKEN у Cloudflare Pages → Settings → Variables and Secrets і перезапустіть деплой.";
    } else if (status === 404) {
      message = "GitHub не знайшов репозиторій або гілку. Перевірте GITHUB_REPO і BASE_BRANCH у змінних середовища.";
    } else if (status) {
      message = `GitHub повернув помилку ${status}.`;
    } else {
      message = "Внутрішня помилка адмінки.";
    }
    console.error("admin api error:", status, detail);
    return new Response(JSON.stringify({ error: `${message} (${detail})` }), {
      status: 502,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
};
