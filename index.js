'use strict';
require('./src/main').run().catch(err => {
  console.error(`::error::${err.message}`);
  process.exitCode = 1;
});
