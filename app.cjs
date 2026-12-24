// Startup file for hosting panels that start the app themselves, such as cPanel's
// "Setup Node.js App" (Passenger). They load this file with require(); the server is an
// ES module, so it is imported from here.
import('./server/index.js').catch((error) => {
  console.error(error);
  process.exit(1);
});
