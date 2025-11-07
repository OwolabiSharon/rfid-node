// import { ExpressAdapter } from "@bull-board/express";
// import { createBullBoard } from "@bull-board/api";
// import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
// import { emailProcessingQueue, eventProcessingQueue } from "../queues";

// const serverAdapter = new ExpressAdapter();
// serverAdapter.setBasePath("/admin/queues");

// createBullBoard({
//   queues: [
//     new BullMQAdapter(emailProcessingQueue),
//     new BullMQAdapter(eventProcessingQueue)
//   ],
//   serverAdapter,
// });

// export { serverAdapter };
