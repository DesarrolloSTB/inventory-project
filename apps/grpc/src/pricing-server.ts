import { ServerCredentials } from "@grpc/grpc-js";
import { createPricingServer } from "./pricing-service";

const ADDRESS = "0.0.0.0:50051"; // all interfaces, so the port of docker-compose.yml works

createPricingServer().bindAsync(ADDRESS, ServerCredentials.createInsecure(), (error) => {
  if (error) throw error;
  console.log(`pricing-service listening on ${ADDRESS}`);
});
