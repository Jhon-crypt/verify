# AutoVerify Database Schema

This directory contains the PostgreSQL database schema for the AutoVerify application. The schema is designed to support identity verification, customer management, session tracking, billing, and administrative features for businesses and their merchants.

## Database Overview

The AutoVerify platform is a comprehensive identity verification system designed for businesses where:

- **Merchants sign up with their businesses** - Both business and merchant information are captured during registration
- **Business-first approach** - Organizations represent actual businesses with verification status, compliance tracking, and risk assessment
- **Multi-user support** - Businesses can have multiple team members with different roles
- **Customer Verification** - Businesses can verify their customers' identities
- **Session Management** - Track verification sessions and their states
- **Document Processing** - Handle uploaded documents and their verification status
- **Liveness Detection** - Face verification with active and passive checks
- **Configuration Management** - Verification workflows and settings
- **Billing System** - Wallet management, transactions, and API usage tracking
- **Audit Trail** - Activity logs and system events
- **API Management** - API keys and access control

## Key Relationships

- **Business Registration**: Merchants sign up with their business information (organizations table)
- **Business Verification**: Each business goes through verification and compliance checking
- **Multi-tenant**: Organizations have multiple users (merchants and team members)
- **Customer Management**: Businesses manage their customers and verification processes
- **Sessions**: Customers have multiple verification sessions
- **Billing**: Track API usage and wallet transactions per business
- **Activity Tracking**: Comprehensive audit trail for all business operations

## Schema Files

1. `01_users_and_organizations.sql` - Business entities, merchants, and signup tracking
2. `02_customers.sql` - Customer and verification data
3. `03_sessions.sql` - Verification sessions
4. `04_documents.sql` - Document storage and verification
5. `05_liveness_checks.sql` - Face verification and liveness detection
6. `06_configurations.sql` - Verification workflows and settings
7. `07_billing.sql` - Payment and billing system
8. `08_api_keys.sql` - API key management
9. `09_logs.sql` - Activity logging and audit trail
10. `10_indexes.sql` - Database indexes for performance
11. `11_functions.sql` - Stored procedures and functions
12. `12_foreign_key_constraints.sql` - Cross-table foreign key constraints

## Installation

### Option 1: Using the Installation Script (Recommended)

The easiest way to install or update the schema:

```bash
cd schema
./run_schema.sh [database_name]
```

Examples:
```bash
# Install to default 'autoverify' database
./run_schema.sh

# Install to custom database name
./run_schema.sh my_autoverify_db
```

The script will:
- Create the database if it doesn't exist
- Run all schema files in the correct order
- Show progress and report any errors
- Handle updates by recreating tables with new changes

### Option 2: Manual Installation

Execute the SQL files in the exact order listed below to avoid dependency issues:

```bash
# Create database (if needed)
createdb autoverify

# Execute schema files in order
psql -d autoverify -f 01_users_and_organizations.sql
psql -d autoverify -f 02_customers.sql
psql -d autoverify -f 03_sessions.sql
psql -d autoverify -f 04_documents.sql
psql -d autoverify -f 05_liveness_checks.sql
psql -d autoverify -f 06_configurations.sql
psql -d autoverify -f 07_billing.sql
psql -d autoverify -f 08_api_keys.sql
psql -d autoverify -f 09_logs.sql
psql -d autoverify -f 10_indexes.sql
psql -d autoverify -f 11_functions.sql
psql -d autoverify -f 12_foreign_key_constraints.sql
```

### Schema Updates

**Important**: All schema files are now **idempotent** - you can run them multiple times safely:

- Tables are dropped and recreated with any schema changes
- Functions use `CREATE OR REPLACE` 
- Foreign key constraints are dropped before being recreated
- No more "already exists" errors!

This means you can make changes to the schema files and simply re-run them to apply updates.

**Important**: The `12_foreign_key_constraints.sql` file must be executed last as it adds foreign key constraints between tables that span multiple schema files.

## Notes

- All timestamps use UTC timezone
- UUIDs are used for primary keys to ensure uniqueness across distributed systems
- JSON columns are used for flexible data storage where appropriate
- Proper indexes are created for query performance
- Foreign key constraints ensure data integrity
- Some foreign key constraints are added in the final step to avoid circular dependencies 