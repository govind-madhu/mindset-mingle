#!/bin/bash

echo "🚀 Starting build process..."

# Step 1: Try to resolve any failed migrations
echo "📦 Step 1: Resolving failed migrations..."
node scripts/resolve-failed-migrations.js
RESOLVE_EXIT=$?

if [ $RESOLVE_EXIT -ne 0 ]; then
  echo "⚠️  Migration resolution had issues, but continuing..."
fi

# Step 2: Deploy migrations
echo "📦 Step 2: Deploying migrations..."
npx prisma migrate deploy
MIGRATE_EXIT=$?

if [ $MIGRATE_EXIT -ne 0 ]; then
  echo "❌ Migration deployment failed with exit code $MIGRATE_EXIT"
  exit $MIGRATE_EXIT
fi

# Step 3: Build Next.js app
echo "📦 Step 3: Building Next.js application..."
next build
BUILD_EXIT=$?

if [ $BUILD_EXIT -ne 0 ]; then
  echo "❌ Next.js build failed with exit code $BUILD_EXIT"
  exit $BUILD_EXIT
fi

echo "✅ Build completed successfully!"
