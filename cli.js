#!/usr/bin/env node
'use strict';
const {validate, read} = require('./check.js');
const [file, ...hosts] = process.argv.slice(2);
if (!file || ['-h','--help'].includes(file)) {
  console.log('Usage: ironlined-egress-check policy.json [required.example.org ...]');
  console.log('Use a regular file relative to this directory. No AWS calls or traffic tests.');
  process.exitCode = file ? 0 : 2;
} else {
  try {
    const count = validate(read(process.cwd(),file),hosts);
    console.log('Policy passed for %d %s. Verify routing and enforcement separately.', count, count === 1 ? 'workload' : 'workloads');
  } catch {
    console.error('Cannot validate this policy. Check the file path, JSON, CIDRs and required hostnames.');
    process.exitCode = 1;
  }
}
