// 1. Dữ liệu bản đồ & Khởi tạo Graph
const roads = [
  "Alice's House-Bob's House",   "Alice's House-Cabin",
  "Alice's House-Post Office",   "Bob's House-Town Hall",
  "Daria's House-Ernie's House", "Daria's House-Town Hall",
  "Ernie's House-Grete's House", "Grete's House-Farm",
  "Grete's House-Shop",          "Marketplace-Farm",
  "Marketplace-Post Office",     "Marketplace-Shop",
  "Marketplace-Town Hall",       "Shop-Town Hall"
];

function buildGraph(edges) {
  let graph = Object.create(null);
  function addEdge(from, to) {
    if (graph[from] == null) {
      graph[from] = [to];
    } else {
      graph[from].push(to);
    }
  }
  for (let [from, to] of edges.map(r => r.split("-"))) {
    addEdge(from, to);
    addEdge(to, from);
  }
  return graph;
}

const roadGraph = buildGraph(roads);

// 2. Trạng thái làng (VillageState)
class VillageState {
  constructor(place, parcels) {
    this.place = place;
    this.parcels = parcels;
  }

  move(destination) {
    if (!roadGraph[this.place].includes(destination)) {
      return this;
    } else {
      let parcels = this.parcels.map(p => {
        if (p.place != this.place) return p;
        return {place: destination, address: p.address};
      }).filter(p => p.place != p.address);
      return new VillageState(destination, parcels);
    }
  }
}

VillageState.random = function(parcelCount = 5) {
  let parcels = [];
  for (let i = 0; i < parcelCount; i++) {
    let address = randomPick(Object.keys(roadGraph));
    let place;
    do {
      place = randomPick(Object.keys(roadGraph));
    } while (place == address);
    parcels.push({place, address});
  }
  return new VillageState("Post Office", parcels);
};

// 3. Các hàm hỗ trợ
function randomPick(array) {
  let choice = Math.floor(Math.random() * array.length);
  return array[choice];
}

function findRoute(graph, from, to) {
  let work = [{at: from, route: []}];
  for (let i = 0; i < work.length; i++) {
    let {at, route} = work[i];
    for (let neighbor of graph[at]) {
      if (neighbor == to) return route.concat(neighbor);
      if (!work.some(w => w.at == neighbor)) {
        work.push({at: neighbor, route: route.concat(neighbor)});
      }
    }
  }
}

function runRobot(state, robot, memory) {
  for (let turn = 0;; turn++) {
    if (state.parcels.length == 0) {
      console.log(`Done in ${turn} turns`);
      break;
    }
    let action = robot(state, memory);
    state = state.move(action.direction);
    memory = action.memory;
    console.log(`Moved to ${action.direction}`);
  }
}

// 4. Các thuật toán Robot
function randomRobot(state) {
  return {direction: randomPick(roadGraph[state.place])};
}

const mailRoute = [
  "Alice's House", "Cabin", "Alice's House", "Bob's House",
  "Town Hall", "Daria's House", "Ernie's House",
  "Grete's House", "Shop", "Grete's House", "Farm",
  "Marketplace", "Post Office"
];

function routeRobot(state, memory = []) {
  if (memory.length == 0) {
    memory = mailRoute;
  }
  return {direction: memory[0], memory: memory.slice(1)};
}

function goalOrientedRobot({place, parcels}, route) {
  if (route.length == 0) {
    let parcel = parcels[0];
    if (parcel.place != place) {
      route = findRoute(roadGraph, place, parcel.place);
    } else {
      route = findRoute(roadGraph, place, parcel.address);
    }
  }
  return {direction: route[0], memory: route.slice(1)};
}

function smartRobot({place, parcels}, route) {
  if (route.length == 0) {
    let routes = parcels.map(parcel => {
      if (parcel.place != place) {
        return {
          route: findRoute(roadGraph, place, parcel.place),
          pickUp: true
        };
      } else {
        return {
          route: findRoute(roadGraph, place, parcel.address),
          pickUp: false
        };
      }
    });
    function score({route, pickUp}) {
      return (pickUp ? 0 : 0.5) - route.length;
    }
    route = routes.reduce((a, b) => score(a) > score(b) ? a : b).route;
  }
  return {direction: route[0], memory: route.slice(1)};
}

// 5. Hàm đếm bước & So sánh Robot
function countSteps(state, robot, memory) {
  for (let steps = 0;; steps++) {
    if (state.parcels.length == 0) return steps;
    let action = robot(state, memory);
    state = state.move(action.direction);
    memory = action.memory;
  }
}

function compareRobots(robot1, memory1, robot2, memory2) {
  let totalSteps1 = 0;
  let totalSteps2 = 0;
  const numTasks = 100;

  console.log(`Bắt đầu thử nghiệm so sánh 2 robot qua ${numTasks} nhiệm vụ...\n`);

  for (let i = 0; i < numTasks; i++) {
    let task = VillageState.random();

    let steps1 = countSteps(task, robot1, memory1);
    let steps2 = countSteps(task, robot2, memory2);

    totalSteps1 += steps1;
    totalSteps2 += steps2;

    console.log(`Nhiệm vụ ${i + 1}: Robot 1 hoàn thành trong ${steps1} bước, Robot 2 hoàn thành trong ${steps2} bước.`);
  }

  let avg1 = totalSteps1 / numTasks;
  let avg2 = totalSteps2 / numTasks;

  console.log(`\nKết quả trung bình sau ${numTasks} nhiệm vụ:`);
  console.log(`Robot 1 trung bình hoàn thành trong ${avg1.toFixed(2)} bước/nhiệm vụ.`);
  console.log(`Robot 2 trung bình hoàn thành trong ${avg2.toFixed(2)} bước/nhiệm vụ.\n`);

  if (avg1 < avg2) {
    console.log(`Kết luận: Robot 1 hiệu quả hơn Robot 2 khoảng ${(avg2 - avg1).toFixed(2)} bước/nhiệm vụ!`);
  } else if (avg2 < avg1) {
    console.log(`Kết luận: Robot 2 hiệu quả hơn Robot 1 khoảng ${(avg1 - avg2).toFixed(2)} bước/nhiệm vụ!`);
  } else {
    console.log("Kết luận: Cả hai robot có hiệu năng tương đương nhau!");
  }
}

// Chạy so sánh
console.log("\n=== So sánh Robot Hướng Mục Tiêu và Robot Thông Minh ===");
compareRobots(goalOrientedRobot, [], smartRobot, []);