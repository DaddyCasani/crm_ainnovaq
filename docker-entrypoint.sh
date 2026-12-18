#!/bin/sh
set -e

if [ -z "$DB_URL" ] && [ -n "$DATABASE_URL" ]; then
  case "$DATABASE_URL" in
    postgres://*|postgresql://*)
      stripped="${DATABASE_URL#postgres://}"
      stripped="${stripped#postgresql://}"
      case "$stripped" in
        *@*)
          creds="${stripped%%@*}"
          hostpart="${stripped#*@}"
          export DB_USER="${DB_USER:-${creds%%:*}}"
          case "$creds" in
            *:*) export DB_PASSWORD="${DB_PASSWORD:-${creds#*:}}" ;;
          esac
          ;;
        *)
          hostpart="$stripped"
          ;;
      esac
      export DB_URL="jdbc:postgresql://${hostpart}"
      ;;
    jdbc:postgresql://*)
      export DB_URL="$DATABASE_URL"
      ;;
  esac
fi

if [ -z "$APP_PUBLIC_BASE_URL" ]; then
  if [ -n "$RENDER_EXTERNAL_URL" ]; then
    export APP_PUBLIC_BASE_URL="$RENDER_EXTERNAL_URL"
  elif [ -n "$RAILWAY_PUBLIC_DOMAIN" ]; then
    export APP_PUBLIC_BASE_URL="https://${RAILWAY_PUBLIC_DOMAIN}"
  fi
fi

exec java -XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -jar /app/app.jar
