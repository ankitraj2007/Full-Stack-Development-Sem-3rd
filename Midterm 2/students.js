// Exp 8: CRUD on studentDB.students  (run with: mongosh students.js)
db = db.getSiblingDB('studentDB');

db.students.deleteMany({}); // clears the collection so the script can be re-run

print('\n--- Insert 5 students ---');
printjson(db.students.insertMany([
  { rollNo: 1, name: 'Aman',  age: 19, course: 'CSE' },
  { rollNo: 2, name: 'Priya', age: 21, course: 'CSE-DS' },
  { rollNo: 3, name: 'Rahul', age: 22, course: 'IT' },
  { rollNo: 4, name: 'Sneha', age: 20, course: 'ECE' },
  { rollNo: 5, name: 'Vikas', age: 23, course: 'CSE' }
]));

print('\n--- Students older than 20 ---');
printjson(db.students.find({ age: { $gt: 20 } }).toArray());

print("\n--- Update Aman's age using $set ---");
printjson(db.students.updateOne({ rollNo: 1 }, { $set: { age: 20 } }));

print('\n--- Delete one student (Vikas) ---');
printjson(db.students.deleteOne({ rollNo: 5 }));

print('\n--- Final records ---');
printjson(db.students.find().toArray());
