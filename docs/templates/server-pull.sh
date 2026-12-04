#!/usr/bin/env bash
# ШАБЛОН (не перевірений на сервері університету). Pull-схема для Варіанту B
# (docs/01-PRODUCTION-LAUNCH.md, розд. 6): сервер сам раз на кілька хвилин забирає
# ГОТОВУ збірку з гілки `deploy`. Вхідні з'єднання не потрібні — лише вихід до GitHub.
#
# Передумови:
#  • GitHub Actions збирає сайт і публікує dist/ у ОКРЕМУ гілку `deploy`
#    (напр. дією peaceiris/actions-gh-pages з publish_branch: deploy) — або на сервері
#    ставиться read-only «deploy key» до цього репозиторію.
#  • На сервері є git і дозволено cron (user crontab).
#
# Налаштування (один раз, під звичайним користувачем сайту):
#   git clone --branch deploy --depth 1 git@github.com:<організація>/sites_fcst.git /home/USER/fcst-deploy
#   ln -sfn /home/USER/fcst-deploy /var/www/fcst        # веб-сервер дивиться на цю папку
#   crontab -e  →   */10 * * * * /home/USER/server-pull.sh >> /home/USER/pull.log 2>&1
set -euo pipefail

REPO_DIR="${REPO_DIR:-/home/USER/fcst-deploy}"
BRANCH="${BRANCH:-deploy}"

cd "$REPO_DIR"
git fetch --depth 1 origin "$BRANCH"
LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse "origin/$BRANCH")"

if [ "$LOCAL" != "$REMOTE" ]; then
  git reset --hard "origin/$BRANCH"
  echo "$(date -Is) оновлено до $REMOTE"
else
  echo "$(date -Is) без змін"
fi
