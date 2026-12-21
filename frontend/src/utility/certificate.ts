//
// Copyright (c) 2026 IndustryFusion Foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

export const formatDateTime = (dateString:string) => {
  const date = new Date(dateString);
  
  // Format date (replacing '/' with '.')
  // const formattedDate = date.toLocaleDateString('de-DE', {
  //   timeZone: 'Europe/Berlin',
  //   year: 'numeric',
  //   month: '2-digit',
  //   day: '2-digit'
  // }).replace(/\//g, '.');
  
  // // Format time (24-hour format)
  // const formattedTime = date.toLocaleTimeString('de-DE', {
  //   timeZone: 'Europe/Berlin',
  //   hour: '2-digit',
  //   minute: '2-digit',
  //   hour12: false
  // });
  // return `${formattedDate} ${formattedTime}`;

  const formattedDate = `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear()}`;
  const formattedTime = `${date.getHours().toString().padStart(2, '0')}.${(date.getMinutes()).toString().padStart(2, '0')}`;
  return `${formattedDate} ${formattedTime}`;
};