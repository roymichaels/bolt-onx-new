#!/usr/bin/env bash
# Build the Android app using EAS
set -e
eas build --platform android --profile production
