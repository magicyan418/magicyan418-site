---
tags:
  - JavaScript
date: 2026/1/6
---
## 前言
<div><img src="../images/数组空位.png" /></div>
上面图片可以看到，数组出现了一个空位，真实数据只有1,2,3,4，length为4，由于空位的原因，length为5。
实际场景：
	处理Table列表Column数据的时候，有一个Drawer抽屉组件可以控制显示勾选的列，要求是显示勾选的列和列的总数数量，发现全选后，勾选的列数量和列的总数量对不上。
解决方式：
``` javascript
Array.filter(Boolean).length
```

在 JavaScript 开发中，数组是最常用的数据结构之一。然而，数组中存在一个容易被忽视但极其诡异的概念——**空位 (Holes)**。

空位不仅仅是 `undefined`，它在不同的遍历方法下表现出完全不一致的行为，是产生 Bug 的隐形杀手。本文将深入剖析空位的成因、表现及解决之道。

## 1. 什么是“空位”？

在 JavaScript 中，数组本质上是对象。

- **有值的索引**：数组对象上有对应的 key（索引）。
    
- **undefined**：数组对象上有 key，且 value 为 `undefined`。
    
- **空位**：数组对象上**根本没有这个 key**，但 `length` 属性却包含它。这类数组通常被称为**稀疏数组 (Sparse Array)**。
    

### 直观对比

```
// 这是一个包含 undefined 的数组
const distinct = [undefined, undefined, undefined];
console.log(0 in distinct); // true (索引0存在)

// 这是一个包含空位的数组
const holes = new Array(3);
console.log(0 in holes); // false (索引0根本不存在！)
```

## 2. 空位是如何产生的？

通常有以下几种常见场景会导致数组产生空位：

### 2.1 使用 `Array` 构造函数

这是最常见的来源。只传递一个数字参数时，它创建的是长度为 N 的空数组，而不是填充了 undefined 的数组。

```
const arr = new Array(3); 
console.log(arr); // [empty × 3]
```

### 2.2 数组字面量中的连逗号

如果在字面量中连续写两个逗号，中间就会产生一个空位。

```
const arr = [1, , 2];
console.log(arr.length); // 3
console.log(arr[1]);     // undefined (访问时返回undefined，但实际是空位)
```

_(注意：数组末尾的逗号 `[1, 2, ]` 通常会被忽略，不会产生空位，长度仍为 2)_

### 2.3 直接指定超出当前长度的索引

如果直接给一个很大的索引赋值，中间未赋值的部分就会变成空位。

```
const arr = ['a'];
arr[10] = 'b';

console.log(arr.length); // 11
// 索引 1 到 9 全是空位
```

### 2.4 修改 `length` 属性

将 length 设置得比当前元素多，扩容的部分是空位。

```
const arr = [1, 2];
arr.length = 5; 
// arr 变成了 [1, 2, empty × 3]
```

### 2.5 使用 `delete` 操作符

`delete` 会删除对象的属性。对数组使用它，会移除该位置的值，但**不会**重新排序索引，从而留下一个空位。

```
const arr = [1, 2, 3];
delete arr[1]; 
console.log(arr); // [1, empty, 3]
// 强烈建议使用 arr.splice(1, 1) 代替 delete
```

## 3. 空位的危害：精神分裂的遍历行为

空位最大的问题在于：**ES5 和 ES6 的方法对待空位的态度完全不同**。这导致了极大的不一致性。

### 3.1 ES5 方法：跳过空位

大多数 ES5 的数组方法（如 `forEach`, `map`, `filter`, `reduce`）会直接**忽略**空位。

```
const arr = [1, , 2]; // 中间是空位

// forEach: 只打印 1 和 2，跳过中间
arr.forEach(x => console.log('forEach:', x)); 

// map: 跳过空位，但保留结构
const mapped = arr.map(x => 'handled');
console.log(mapped); // ['handled', empty, 'handled']

// filter: 直接移除空位
const filtered = arr.filter(() => true);
console.log(filtered); // [1, 2] (长度变为2)
```

### 3.2 ES6+ 方法：视为空位为 `undefined`

ES6 新增的方法（以及 `for...of` 循环）通常将空位视为 `undefined` 并进行处理。

```
const arr = [1, , 2];

// Array.from
console.log(Array.from(arr)); // [1, undefined, 2]

// 扩展运算符 (...)
console.log([...arr]); // [1, undefined, 2]

// for...of
for (const item of arr) {
    console.log('for-of:', item); 
    // 依次打印: 1, undefined, 2
}

// find / findIndex
const found = arr.findIndex(x => x === undefined);
console.log(found); // 1 (它真的找到了那个空位)
```

### 行为总结表

|方法类型|具体方法|对待空位的行为|
|---|---|---|
|**ES5**|`forEach`, `filter`, `reduce`, `every`, `some`|**直接跳过** (忽略)|
|**ES5**|`map`|**跳过运算**，但结果数组保留空位|
|**ES5**|`join`, `toString`|视为空字符串 `""`|
|**ES6+**|`Array.from`, `...`, `for...of`, `find`, `includes`|**视为 `undefined`**|

## 4. 解决方案与最佳实践

为了避免不一致性带来的 Bug，我们应该尽量避免创建稀疏数组，或者在使用前将其“致密化”。

### 4.1 初始化的正确姿势

**错误 (创建了空位):**

```
const arr = new Array(3); // [empty × 3]
```

**正确 (创建全为 undefined 的实数组):**

```
// 方法 A: 使用 Array.from (推荐)
const arr1 = Array.from({ length: 3 }); 
// [undefined, undefined, undefined]

// 方法 B: 使用 fill
const arr2 = new Array(3).fill(0); 
// [0, 0, 0]

// 方法 C: 扩展运算符
const arr3 = [...new Array(3)]; 
// [undefined, undefined, undefined]
```

### 4.2 修复已有的稀疏数组

如果你已经得到了一个含有空位的数组，想要安全地遍历它，最好先将其转换为密集数组。

**利用 `Array.from` 或 扩展运算符：**

```
const sparse = [1, , 3];

// 转换
const dense = Array.from(sparse);
// 或者
const dense2 = [...sparse];

// 现在 map 可以正常处理每一项了
dense.map(x => x || 'default'); // [1, 'default', 3]
```

### 4.3 避免使用 `delete`

永远不要在数组上使用 `delete`。

- 如果要删除元素并改变长度：使用 `splice`。
    
- 如果要清空该位置但保留长度：显式赋值为 `null` 或 `undefined`。
    

```
const arr = [1, 2, 3];

// ❌ 错误：产生空位
delete arr[1]; 

// ✅ 正确：移除元素
arr.splice(1, 1); 

// ✅ 正确：占位
arr[1] = null;
```

## 5. 总结

JavaScript 的数组空位是历史遗留设计与新标准碰撞产生的“怪胎”。

1. **空位 != undefined**：空位是位置上没有任何东西。
    
2. **分裂的行为**：老方法跳过它，新方法把它当 undefined。
    
3. **主要对策**：
    
    - 初始化数组尽量使用 `Array.from({ length: n })`。
        
    - 遍历未知数组前，考虑先用 `Array.from()` 清洗一遍。
        
    - 严禁使用 `delete` 操作数组。
        

保持数组“密集”，是写出健壮 JS 代码的关键细节之一。