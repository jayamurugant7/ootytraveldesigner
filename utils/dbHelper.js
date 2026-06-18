const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dataDir = path.join(__dirname, '../data');

const getFilePath = (modelName) => {
  return path.join(dataDir, `${modelName.toLowerCase()}s.json`);
};

const readData = (modelName) => {
  const file = getFilePath(modelName);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify([], null, 2));
    return [];
  }
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
};

const writeData = (modelName, data) => {
  const file = getFilePath(modelName);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

const matchQuery = (item, query) => {
  if (!query || Object.keys(query).length === 0) return true;
  return Object.keys(query).every(key => {
    // Basic array or object comparisons
    if (query[key] && typeof query[key] === 'object' && !Array.isArray(query[key])) {
      // Handle operators like $ne, $gte, etc.
      const op = Object.keys(query[key])[0];
      const val = query[key][op];
      if (op === '$ne') return item[key] !== val;
      if (op === '$in') return Array.isArray(val) && val.includes(item[key]);
    }
    return String(item[key]) === String(query[key]);
  });
};

const dbHelper = {
  find: async (Model, query = {}) => {
    if (!global.useFileDb) {
      return await Model.find(query).exec();
    }
    const data = readData(Model.modelName);
    return data.filter(item => matchQuery(item, query));
  },

  findOne: async (Model, query = {}) => {
    if (!global.useFileDb) {
      return await Model.findOne(query).exec();
    }
    const data = readData(Model.modelName);
    const result = data.find(item => matchQuery(item, query));
    return result || null;
  },

  findById: async (Model, id) => {
    if (!global.useFileDb) {
      return await Model.findById(id).exec();
    }
    const data = readData(Model.modelName);
    const result = data.find(item => item._id === id);
    return result || null;
  },

  create: async (Model, data) => {
    if (!global.useFileDb) {
      const doc = new Model(data);
      return await doc.save();
    }
    const list = readData(Model.modelName);
    const record = {
      _id: crypto.randomBytes(12).toString('hex'),
      ...data
    };
    
    // Apply Mongoose schema defaults
    if (Model.schema && Model.schema.paths) {
      Object.keys(Model.schema.paths).forEach(key => {
        if (record[key] === undefined && Model.schema.paths[key].defaultValue !== undefined) {
          const def = Model.schema.paths[key].defaultValue;
          record[key] = typeof def === 'function' ? def() : def;
        }
      });
    }

    list.push(record);
    writeData(Model.modelName, list);
    return record;
  },

  findByIdAndUpdate: async (Model, id, updateData) => {
    if (!global.useFileDb) {
      return await Model.findByIdAndUpdate(id, updateData, { new: true }).exec();
    }
    const list = readData(Model.modelName);
    const index = list.findIndex(item => item._id === id);
    if (index === -1) return null;
    
    // Support mongoose updates like $set
    let actualUpdates = updateData;
    if (updateData.$set) {
      actualUpdates = { ...list[index], ...updateData.$set };
    } else {
      actualUpdates = { ...list[index], ...updateData };
    }
    
    list[index] = { ...list[index], ...actualUpdates };
    writeData(Model.modelName, list);
    return list[index];
  },

  findByIdAndDelete: async (Model, id) => {
    if (!global.useFileDb) {
      return await Model.findByIdAndDelete(id).exec();
    }
    const list = readData(Model.modelName);
    const index = list.findIndex(item => item._id === id);
    if (index === -1) return null;
    const deleted = list.splice(index, 1)[0];
    writeData(Model.modelName, list);
    return deleted;
  },

  countDocuments: async (Model, query = {}) => {
    if (!global.useFileDb) {
      return await Model.countDocuments(query).exec();
    }
    const list = readData(Model.modelName);
    return list.filter(item => matchQuery(item, query)).length;
  }
};

module.exports = dbHelper;
