
function createRandom(seed = 42) {
  let state = seed;

  return function () {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function generateWorkload(type, requestCount = 10000, keyRange = 1000) {
  const random = createRandom(42);
  const requests = [];

  for (let i = 0; i < requestCount; i++) {
    let key;

    if (type === "uniform") {
      key = Math.floor(random() * keyRange);
    } 
    
    else if (type === "hotspot") {
      key = random() < 0.8
        ? Math.floor(random() * 20)
        : Math.floor(random() * keyRange);
    } 
    
    else if (type === "sequential") {
      key = i % keyRange;
    } 
    
    else if (type === "looping") {
      key = i % 100;
    }

    else if (type === "temporal-shift") {
      const shift = i < requestCount / 2 ? 0 : Math.floor(keyRange / 2);

      key = random() < 0.9
        ? shift + Math.floor(random() * 20)
        : Math.floor(random() * keyRange);
    }

    else if (type === "scan-pollution") {
      key = random() < 0.8
        ? Math.floor(random() * 20)
        : 20 + (i % (keyRange - 20));
    }

    else {
      throw new Error("Unknown workload type");
    }

    requests.push(key);
  }

  return requests;
}

module.exports = generateWorkload;
