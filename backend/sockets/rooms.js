// export function handleJoinRooms(socket) {
//   socket.on("join-user-room", (userId) => {
//     if (!userId) return;
//     socket.userId = userId;

//     socket.join(`user-${userId}`);
//     console.log(`Joined room: user-${userId}`);
//   });

//   socket.on("disconnect", () => {
//     console.log(`User ${socket.userId} disconnected`);
//   });
// }
