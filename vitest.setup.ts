import "reflect-metadata";
import { register } from "ts-node";

register({
  transpileOnly: true,
  compilerOptions: {
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
  },
});
