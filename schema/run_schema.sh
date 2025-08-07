#!/bin/bash

# AutoVerify Database Schema Installation Script
# This script runs all schema files in the correct order

# Set database name (change this to your database name)
DB_NAME=${1:-autoverify}

# Check if database exists, create if it doesn't
if ! psql -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
    echo "Creating database: $DB_NAME"
    createdb $DB_NAME
else
    echo "Database $DB_NAME already exists"
fi

echo "Running AutoVerify schema installation on database: $DB_NAME"
echo "=================================================="

# Array of schema files in execution order
schema_files=(
    "01_users_and_organizations.sql"
    "02_customers.sql"
    "03_sessions.sql"
    "04_documents.sql"
    "05_liveness_checks.sql"
    "06_configurations.sql"
    "07_billing.sql"
    "08_api_keys.sql"
    "09_logs.sql"
    "10_indexes.sql"
    "11_functions.sql"
    "12_foreign_key_constraints.sql"
)

# Run each schema file
for file in "${schema_files[@]}"; do
    echo "Executing: $file"
    if psql -d $DB_NAME -f "$file" -q; then
        echo "✅ $file completed successfully"
    else
        echo "❌ $file failed"
        exit 1
    fi
done

echo "=================================================="
echo "🎉 AutoVerify database schema installation completed successfully!"
echo "Database: $DB_NAME"
echo "Tables created/updated: $(psql -d $DB_NAME -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';")" 