/*
  # Initial Schema Setup for Dengue Monitoring System

  1. New Tables
    - companies
      - Basic company information and settings
    - users
      - User authentication and role management
    - dengue_reports
      - Dengue focus reports with location and status
    - report_actions
      - Tracking of actions taken on reports
    
  2. Security
    - RLS policies for each table
    - Role-based access control
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Companies Table
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Users Table
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id uuid REFERENCES auth.users(id),
  company_id uuid REFERENCES companies(id),
  role TEXT NOT NULL CHECK (role IN ('citizen', 'analyst', 'supervisor', 'admin')),
  full_name TEXT,
  phone TEXT,
  cpf TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(cpf)
);

-- Dengue Reports Table
CREATE TABLE dengue_reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id),
  company_id uuid REFERENCES companies(id),
  photo_url TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Report Actions Table
CREATE TABLE report_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id uuid REFERENCES dengue_reports(id),
  actor_id uuid REFERENCES users(id),
  action TEXT NOT NULL CHECK (action IN ('review', 'resolve')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dengue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;

-- Companies Policies
CREATE POLICY "Companies visible to authenticated users" ON companies
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Companies editable by admins only" ON companies
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.auth_id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Users Policies
CREATE POLICY "Users can view their own data" ON users
  FOR SELECT TO authenticated
  USING (auth_id = auth.uid());

CREATE POLICY "Admins can manage all users" ON users
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.auth_id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Dengue Reports Policies
CREATE POLICY "Anyone can create reports" ON dengue_reports
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Reports visible to company users" ON dengue_reports
  FOR SELECT TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users
      WHERE users.auth_id = auth.uid()
    )
  );

CREATE POLICY "Analysts and above can update reports" ON dengue_reports
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.auth_id = auth.uid()
      AND users.role IN ('analyst', 'supervisor', 'admin')
    )
  );

-- Report Actions Policies
CREATE POLICY "Actions visible to company users" ON report_actions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM dengue_reports
      WHERE dengue_reports.id = report_actions.report_id
      AND dengue_reports.company_id IN (
        SELECT company_id FROM users
        WHERE users.auth_id = auth.uid()
      )
    )
  );

CREATE POLICY "Analysts and above can create actions" ON report_actions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.auth_id = auth.uid()
      AND users.role IN ('analyst', 'supervisor', 'admin')
    )
  );